<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\PaginatesApiResults;
use App\Http\Controllers\Controller;
use App\Http\Resources\PatientRecordResource;
use App\Http\Resources\PatientSummaryResource;
use App\Models\Appointment;
use App\Models\MedicalAccessLog;
use App\Models\PatientRecord;
use App\Models\User;
use App\Services\MedicalAccessLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class PatientController extends Controller
{
    use PaginatesApiResults;

    public function __construct(
        private readonly MedicalAccessLogger $accessLogger,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $actor = $this->authenticatedUser($request);
        abort_unless($actor->hasAnyRole([User::ROLE_DOCTOR, User::ROLE_SECRETARY]), 403);

        $query = User::query()
            ->where('role', User::ROLE_PATIENT)
            ->select(['id', 'name', 'email', 'phone'])
            ->addSelect([
                'last_visit' => Appointment::query()
                    ->selectRaw('MAX(starts_at)')
                    ->whereColumn('appointments.patient_id', 'users.id')
                    ->where('status', Appointment::STATUS_PLANNED)
                    ->when($actor->isDoctor(), fn ($q) => $q->where('doctor_id', $actor->id)),
            ]);

        if ($actor->isDoctor()) {
            $query->where(function ($subQuery) use ($actor): void {
                $subQuery->whereHas('appointments', fn ($q) => $q->where('doctor_id', $actor->id))
                    ->orWhereHas('patientRecords', fn ($q) => $q->where('doctor_id', $actor->id))
                    ->orWhereHas('prescriptions', fn ($q) => $q->where('doctor_id', $actor->id));
            });
        }

        return PatientSummaryResource::collection(
            $query->orderBy('name')->paginate($this->resolvePerPage($request))
        );
    }

    public function records(Request $request, int $patient): AnonymousResourceCollection
    {
        $actor = $this->authenticatedUser($request);
        $patientUser = $this->findPatientOrFail($patient);

        if (Gate::forUser($actor)->denies('viewForPatient', [PatientRecord::class, $patientUser])) {
            $this->accessLogger->record(
                $request,
                $actor,
                $patientUser->id,
                'patient_record',
                null,
                'list_patient_records',
                MedicalAccessLog::OUTCOME_DENIED,
            );

            abort(403);
        }

        $records = $patientUser->patientRecords()
            ->with('doctor:id,name')
            ->latest('id')
            ->paginate($this->resolvePerPage($request));

        $this->accessLogger->record(
            $request,
            $actor,
            $patientUser->id,
            'patient_record',
            null,
            'list_patient_records',
            MedicalAccessLog::OUTCOME_ALLOWED,
        );

        return PatientRecordResource::collection($records);
    }

    public function storeRecord(Request $request, int $patient): JsonResponse
    {
        $actor = $this->authenticatedUser($request);
        $patientUser = $this->findPatientOrFail($patient);

        if (Gate::forUser($actor)->denies('createForPatient', [PatientRecord::class, $patientUser])) {
            $this->accessLogger->record(
                $request,
                $actor,
                $patientUser->id,
                'patient_record',
                null,
                'create_patient_record',
                MedicalAccessLog::OUTCOME_DENIED,
            );

            abort(403);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'details' => ['nullable', 'string', 'max:2000'],
        ]);

        $record = $patientUser->patientRecords()->create([
            'title' => $validated['title'],
            'details' => $validated['details'] ?? null,
            'doctor_id' => $actor->id,
        ]);

        $this->accessLogger->record(
            $request,
            $actor,
            $patientUser->id,
            'patient_record',
            $record->id,
            'create_patient_record',
            MedicalAccessLog::OUTCOME_ALLOWED,
        );

        return (new PatientRecordResource($record->load('doctor:id,name')))
            ->response()
            ->setStatusCode(201);
    }

    private function findPatientOrFail(int $patientId): User
    {
        return User::query()
            ->where('role', User::ROLE_PATIENT)
            ->findOrFail($patientId);
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);

        return $user;
    }
}
