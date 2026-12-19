<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\PaginatesApiResults;
use App\Http\Controllers\Controller;
use App\Http\Resources\StaffAppointmentResource;
use App\Models\Appointment;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class StaffAppointmentController extends Controller
{
    use PaginatesApiResults;

    public function agenda(Request $request): AnonymousResourceCollection
    {
        $doctor = $this->authenticatedUser($request);
        abort_unless($doctor->isDoctor(), 403);

        $appointments = $doctor->doctorAppointments()
            ->with(['patient:id,name', 'doctor:id,name,specialty'])
            ->orderBy('starts_at')
            ->paginate($this->resolvePerPage($request));

        return StaffAppointmentResource::collection($appointments);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $secretary = $this->authenticatedUser($request);
        abort_unless($secretary->isSecretary(), 403);

        $appointments = Appointment::query()
            ->with(['patient:id,name', 'doctor:id,name,specialty'])
            ->orderBy('starts_at')
            ->paginate($this->resolvePerPage($request));

        return StaffAppointmentResource::collection($appointments);
    }

    public function destroy(Request $request, int $appointment): JsonResponse
    {
        $secretary = $this->authenticatedUser($request);
        $record = Appointment::query()
            ->with(['patient:id,name', 'doctor:id,name,specialty'])
            ->findOrFail($appointment);

        abort_if(Gate::forUser($secretary)->denies('cancelAsStaff', $record), 403);

        if ($record->status === Appointment::STATUS_CANCELLED) {
            return response()->json([
                'message' => 'Ce rendez-vous est déjà annulé.',
            ], 422);
        }

        $record->status = Appointment::STATUS_CANCELLED;
        $record->cancelled_at = now();
        $record->cancelled_by = $secretary->id;
        $record->save();

        return (new StaffAppointmentResource($record))->response();
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);

        return $user;
    }
}
