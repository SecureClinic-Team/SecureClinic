<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\PaginatesApiResults;
use App\Http\Controllers\Controller;
use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Models\User;
use App\Services\AppointmentSlotService;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AppointmentController extends Controller
{
    use PaginatesApiResults;

    public function __construct(
        private readonly AppointmentSlotService $slots,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $patient = $this->authenticatedPatient($request);

        $appointments = $patient->appointments()
            ->with('doctor:id,name,specialty')
            ->orderBy('starts_at')
            ->paginate($this->resolvePerPage($request));

        return AppointmentResource::collection($appointments);
    }

    public function store(Request $request): JsonResponse
    {
        $patient = $this->authenticatedPatient($request);

        $validated = $request->validate([
            'doctor_id' => ['required', 'integer'],
            'starts_at' => ['required', 'date'],
        ]);

        $doctor = User::query()
            ->where('role', User::ROLE_DOCTOR)
            ->find((int) $validated['doctor_id']);

        if (! $doctor instanceof User) {
            return response()->json([
                'message' => 'Médecin introuvable.',
                'errors' => ['doctor_id' => ['Le médecin sélectionné est invalide.']],
            ], 422);
        }

        $startsAt = CarbonImmutable::parse((string) $validated['starts_at'])->utc();

        if (! $this->slots->isValidBookingTime($startsAt)) {
            return response()->json([
                'message' => 'Créneau invalide.',
                'errors' => ['starts_at' => ['Le créneau doit être futur, dans les 90 jours et sur une demi-heure exacte.']],
            ], 422);
        }

        $activeCount = $patient->appointments()
            ->where('status', Appointment::STATUS_PLANNED)
            ->where('starts_at', '>=', now())
            ->count();

        if ($activeCount >= Appointment::MAX_ACTIVE_PER_PATIENT) {
            return response()->json([
                'message' => sprintf('Limite atteinte : %d rendez-vous actifs maximum par patient.', Appointment::MAX_ACTIVE_PER_PATIENT),
            ], 422);
        }

        try {
            $appointment = DB::transaction(function () use ($patient, $doctor, $startsAt): ?Appointment {
                if ($this->slots->hasConflict($doctor, $startsAt)) {
                    return null;
                }

                $created = new Appointment([
                    'doctor_id' => $doctor->id,
                    'starts_at' => $startsAt,
                ]);
                $created->patient_id = $patient->id;
                $created->status = Appointment::STATUS_PLANNED;
                $created->save();

                return $created;
            });
        } catch (UniqueConstraintViolationException) {
            $appointment = null;
        }

        if (! $appointment instanceof Appointment) {
            return response()->json([
                'message' => 'Ce créneau n\'est plus disponible.',
            ], 409);
        }

        return (new AppointmentResource($appointment->load('doctor:id,name,specialty')))
            ->response()
            ->setStatusCode(201);
    }

    public function destroy(Request $request, int $appointment): JsonResponse
    {
        $patient = $this->authenticatedPatient($request);

        $record = Appointment::query()->with('doctor:id,name,specialty')->findOrFail($appointment);

        if (Gate::forUser($patient)->denies('cancelAsPatient', $record)) {
            abort(404);
        }

        if ($record->status === Appointment::STATUS_CANCELLED) {
            return response()->json([
                'message' => 'Ce rendez-vous est déjà annulé.',
            ], 422);
        }

        if (! $record->canBeCancelledByPatient()) {
            return response()->json([
                'message' => 'Annulation refusée : un rendez-vous ne peut pas être annulé à moins de 24 heures.',
            ], 422);
        }

        $record->status = Appointment::STATUS_CANCELLED;
        $record->cancelled_at = now();
        $record->cancelled_by = $patient->id;
        $record->save();

        return (new AppointmentResource($record))->response();
    }

    private function authenticatedPatient(Request $request): User
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);
        abort_unless($user->isPatient(), 403);

        return $user;
    }
}
