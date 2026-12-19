<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\PaginatesApiResults;
use App\Http\Controllers\Controller;
use App\Http\Resources\PatientRecordResource;
use App\Models\MedicalAccessLog;
use App\Models\PatientRecord;
use App\Models\User;
use App\Services\MedicalAccessLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class PatientRecordController extends Controller
{
    use PaginatesApiResults;

    public function __construct(
        private readonly MedicalAccessLogger $accessLogger,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $user = $this->authenticatedUser($request);
        $records = $user->patientRecords()
            ->with('doctor:id,name')
            ->latest('id')
            ->paginate($this->resolvePerPage($request));

        $this->accessLogger->record(
            $request,
            $user,
            $user->id,
            'patient_record',
            null,
            'list',
            MedicalAccessLog::OUTCOME_ALLOWED,
        );

        return PatientRecordResource::collection($records);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->authenticatedUser($request);
        // Ce dossier est celui du compte connecté : seul un patient en a un.
        // Le personnel soignant écrit dans le dossier d'un patient via /patients/{id}/records.
        abort_unless($user->isPatient(), 403);
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'details' => ['nullable', 'string', 'max:2000'],
        ]);

        $record = $user->patientRecords()->create($validated);

        $this->accessLogger->record(
            $request,
            $user,
            $user->id,
            'patient_record',
            $record->id,
            'create',
            MedicalAccessLog::OUTCOME_ALLOWED,
        );

        return (new PatientRecordResource($record->load('doctor:id,name')))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, int $record): JsonResponse
    {
        $user = $this->authenticatedUser($request);
        $patientRecord = PatientRecord::query()
            ->with('doctor:id,name')
            ->find($record);

        if (! $patientRecord instanceof PatientRecord || Gate::forUser($user)->denies('viewOwn', $patientRecord)) {
            $this->accessLogger->record(
                $request,
                $user,
                $patientRecord?->user_id,
                'patient_record',
                $record,
                'read',
                MedicalAccessLog::OUTCOME_DENIED,
            );

            abort(404);
        }

        $this->accessLogger->record(
            $request,
            $user,
            $patientRecord->user_id,
            'patient_record',
            $patientRecord->id,
            'read',
            MedicalAccessLog::OUTCOME_ALLOWED,
        );

        return (new PatientRecordResource($patientRecord))->response();
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);

        return $user;
    }
}
