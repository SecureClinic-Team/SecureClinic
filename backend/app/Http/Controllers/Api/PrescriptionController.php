<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\PaginatesApiResults;
use App\Http\Controllers\Controller;
use App\Http\Resources\PrescriptionResource;
use App\Models\MedicalAccessLog;
use App\Models\Prescription;
use App\Models\User;
use App\Services\MedicalAccessLogger;
use App\Services\PrescriptionPdfStorage;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PrescriptionController extends Controller
{
    use PaginatesApiResults;

    public function __construct(
        private readonly PrescriptionPdfStorage $pdfStorage,
        private readonly MedicalAccessLogger $accessLogger,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $actor = $this->authenticatedUser($request);

        if ($actor->isPatient()) {
            $prescriptions = $actor->prescriptions()
                ->with('doctor:id,name')
                ->latest('issued_at')
                ->paginate($this->resolvePerPage($request));

            $this->accessLogger->record(
                $request,
                $actor,
                $actor->id,
                'prescription',
                null,
                'list',
                MedicalAccessLog::OUTCOME_ALLOWED,
            );

            return PrescriptionResource::collection($prescriptions);
        }

        if ($actor->isDoctor()) {
            $prescriptions = $actor->issuedPrescriptions()
                ->with('doctor:id,name')
                ->latest('issued_at')
                ->paginate($this->resolvePerPage($request));

            $this->accessLogger->record(
                $request,
                $actor,
                null,
                'prescription',
                null,
                'list_issued',
                MedicalAccessLog::OUTCOME_ALLOWED,
            );

            return PrescriptionResource::collection($prescriptions);
        }

        $this->accessLogger->record(
            $request,
            $actor,
            null,
            'prescription',
            null,
            'list',
            MedicalAccessLog::OUTCOME_DENIED,
        );

        abort(403);
    }

    public function forPatient(Request $request, int $patient): AnonymousResourceCollection
    {
        $actor = $this->authenticatedUser($request);
        $patientUser = User::query()
            ->where('role', User::ROLE_PATIENT)
            ->findOrFail($patient);

        if (Gate::forUser($actor)->denies('viewForPatient', [Prescription::class, $patientUser])) {
            $this->accessLogger->record(
                $request,
                $actor,
                $patientUser->id,
                'prescription',
                null,
                'list_patient_prescriptions',
                MedicalAccessLog::OUTCOME_DENIED,
            );

            abort(403);
        }

        $prescriptions = $patientUser->prescriptions()
            ->with('doctor:id,name')
            ->latest('issued_at')
            ->paginate($this->resolvePerPage($request));

        $this->accessLogger->record(
            $request,
            $actor,
            $patientUser->id,
            'prescription',
            null,
            'list_patient_prescriptions',
            MedicalAccessLog::OUTCOME_ALLOWED,
        );

        return PrescriptionResource::collection($prescriptions);
    }

    public function store(Request $request, int $patient): JsonResponse
    {
        $actor = $this->authenticatedUser($request);
        $patientUser = User::query()
            ->where('role', User::ROLE_PATIENT)
            ->findOrFail($patient);

        if (Gate::forUser($actor)->denies('createForPatient', [Prescription::class, $patientUser])) {
            $this->accessLogger->record(
                $request,
                $actor,
                $patientUser->id,
                'prescription',
                null,
                'create',
                MedicalAccessLog::OUTCOME_DENIED,
            );

            abort(403);
        }

        $validated = $request->validate([
            'medication' => ['required', 'string', 'max:255'],
            'instructions' => ['required', 'string', 'max:2000'],
            'issued_at' => ['nullable', 'date'],
            'pdf' => ['required', 'file', 'mimes:pdf', 'mimetypes:application/pdf', 'max:5120'],
        ]);

        $uploadedPdf = $request->file('pdf');
        abort_unless($uploadedPdf instanceof UploadedFile, 422);

        $stored = $this->pdfStorage->validateAndStore($uploadedPdf);

        $issuedAt = isset($validated['issued_at'])
            ? CarbonImmutable::parse((string) $validated['issued_at'])->utc()
            : CarbonImmutable::now('UTC');

        $prescription = $patientUser->prescriptions()->create([
            'doctor_id' => $actor->id,
            'issued_at' => $issuedAt,
            'medication' => $validated['medication'],
            'instructions' => $validated['instructions'],
            'pdf_path' => $stored['path'],
            'pdf_sha256' => $stored['sha256'],
            'pdf_size' => $stored['size'],
        ]);

        $this->accessLogger->record(
            $request,
            $actor,
            $patientUser->id,
            'prescription',
            $prescription->id,
            'create',
            MedicalAccessLog::OUTCOME_ALLOWED,
        );

        return (new PrescriptionResource($prescription->load('doctor:id,name')))
            ->response()
            ->setStatusCode(201);
    }

    public function downloadPdf(Request $request, int $prescription): StreamedResponse
    {
        $actor = $this->authenticatedUser($request);
        $record = Prescription::query()->find($prescription);

        if (! $record instanceof Prescription) {
            $this->accessLogger->record(
                $request,
                $actor,
                null,
                'prescription',
                $prescription,
                'download_pdf',
                MedicalAccessLog::OUTCOME_DENIED,
            );

            abort(404);
        }

        if (Gate::forUser($actor)->denies('view', $record)) {
            $this->accessLogger->record(
                $request,
                $actor,
                $record->patient_id,
                'prescription',
                $record->id,
                'download_pdf',
                MedicalAccessLog::OUTCOME_DENIED,
            );

            abort($actor->isPatient() ? 404 : 403);
        }

        $this->accessLogger->record(
            $request,
            $actor,
            $record->patient_id,
            'prescription',
            $record->id,
            'download_pdf',
            MedicalAccessLog::OUTCOME_ALLOWED,
        );

        return $this->pdfStorage->download($record);
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);

        return $user;
    }
}
