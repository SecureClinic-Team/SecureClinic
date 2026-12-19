<?php

namespace Tests\Feature\Api;

use App\Models\Appointment;
use App\Models\MedicalAccessLog;
use App\Models\Prescription;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PrescriptionTest extends TestCase
{
    use RefreshDatabase;

    private const MINIMAL_VALID_PDF = "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n";

    public function test_treating_doctor_can_upload_verified_pdf_and_patient_can_download_it(): void
    {
        Storage::fake('local');

        $patient = User::factory()->patient()->create();
        $doctor = User::factory()->doctor('Médecine générale')->create(['name' => 'Dr Amina Benali']);

        $appointment = new Appointment([
            'doctor_id' => $doctor->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(2)->setTime(9, 0, 0),
        ]);
        $appointment->patient_id = $patient->id;
        $appointment->save();

        Sanctum::actingAs($doctor);

        $pdfFile = UploadedFile::fake()->createWithContent(
            '../../evil-name.pdf',
            self::MINIMAL_VALID_PDF,
        );

        $createResponse = $this->post("/api/patients/{$patient->id}/prescriptions", [
            'medication' => 'Paracétamol 1 g',
            'instructions' => '1 comprimé matin et soir pendant 5 jours.',
            'pdf' => $pdfFile,
        ], ['Accept' => 'application/json']);

        $createResponse->assertCreated()
            ->assertJsonPath('data.medication', 'Paracétamol 1 g')
            ->assertJsonPath('data.doctor', 'Dr Amina Benali')
            ->assertJsonMissingPath('data.pdf_path')
            ->assertJsonMissingPath('data.pdf_sha256');

        $prescriptionId = (int) $createResponse->json('data.id');
        $prescription = Prescription::query()->findOrFail($prescriptionId);

        // Verify stored privately with random UUID filename (never client filename).
        $this->assertStringStartsWith('prescriptions/', $prescription->pdf_path);
        $this->assertStringNotContainsString('evil-name', $prescription->pdf_path);
        Storage::disk('local')->assertExists($prescription->pdf_path);
        $this->assertSame($patient->id, $prescription->patient->id);

        // Verify medication & instructions are encrypted at rest in raw DB.
        /** @var object{medication: string, instructions: string}|null $rawRow */
        $rawRow = DB::table('prescriptions')->where('id', $prescriptionId)->first();
        $this->assertNotNull($rawRow);
        $this->assertStringNotContainsString('Paracétamol', $rawRow->medication);
        $this->assertStringNotContainsString('comprimé', $rawRow->instructions);

        // Doctor can list their issued prescriptions and patient prescriptions.
        $this->getJson('/api/prescriptions')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/patients/{$patient->id}/prescriptions")->assertOk()->assertJsonCount(1, 'data');
        $this->get("/api/prescriptions/{$prescriptionId}/pdf", ['Accept' => 'application/pdf'])
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        // Patient can list and download their own PDF prescription.
        Sanctum::actingAs($patient);
        $this->getJson('/api/prescriptions')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $prescriptionId);

        $download = $this->get("/api/prescriptions/{$prescriptionId}/pdf");
        $download->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')
            ->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertSame(self::MINIMAL_VALID_PDF, $download->streamedContent());

        // Download access was logged.
        $this->assertDatabaseHas('medical_access_logs', [
            'actor_id' => $patient->id,
            'patient_id' => $patient->id,
            'resource_type' => 'prescription',
            'resource_id' => $prescriptionId,
            'action' => 'download_pdf',
            'outcome' => MedicalAccessLog::OUTCOME_ALLOWED,
        ]);
    }

    public function test_prescription_upload_rejects_fake_pdf_and_oversized_files(): void
    {
        Storage::fake('local');

        $patient = User::factory()->patient()->create();
        $doctor = User::factory()->doctor()->create();

        $appointment = new Appointment([
            'doctor_id' => $doctor->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(2)->setTime(9, 0, 0),
        ]);
        $appointment->patient_id = $patient->id;
        $appointment->save();

        Sanctum::actingAs($doctor);

        // Spoofed PDF (no %PDF- magic bytes) rejected.
        $fakePdf = UploadedFile::fake()->createWithContent('spoofed.pdf', '<?php echo "not a pdf"; ?>');
        $this->post("/api/patients/{$patient->id}/prescriptions", [
            'medication' => 'Test',
            'instructions' => 'Test',
            'pdf' => $fakePdf,
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['pdf']);

        // Oversized PDF (> 5 MiB) rejected.
        $oversizedPdf = UploadedFile::fake()->create('huge.pdf', 5121, 'application/pdf');
        $this->post("/api/patients/{$patient->id}/prescriptions", [
            'medication' => 'Test',
            'instructions' => 'Test',
            'pdf' => $oversizedPdf,
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['pdf']);

        $this->assertSame(0, Prescription::query()->count());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_unauthorized_users_cannot_list_create_or_download_prescriptions(): void
    {
        Storage::fake('local');

        $patientA = User::factory()->patient()->create();
        $patientB = User::factory()->patient()->create();
        $treatingDoctor = User::factory()->doctor()->create();
        $otherDoctor = User::factory()->doctor()->create();
        $secretary = User::factory()->secretary()->create();
        $admin = User::factory()->admin()->create();

        $appointment = new Appointment([
            'doctor_id' => $treatingDoctor->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(2)->setTime(14, 30, 0),
        ]);
        $appointment->patient_id = $patientA->id;
        $appointment->save();

        Sanctum::actingAs($treatingDoctor);
        $createResponse = $this->post("/api/patients/{$patientA->id}/prescriptions", [
            'medication' => 'Vitamine D',
            'instructions' => '1 ampoule par mois.',
            'pdf' => UploadedFile::fake()->createWithContent('ord.pdf', self::MINIMAL_VALID_PDF),
        ], ['Accept' => 'application/json'])->assertCreated();

        $prescriptionId = (int) $createResponse->json('data.id');

        // Patient B cannot see or download Patient A's prescription (API1).
        Sanctum::actingAs($patientB);
        $this->getJson('/api/prescriptions')->assertOk()->assertJsonCount(0, 'data');
        $this->get("/api/prescriptions/{$prescriptionId}/pdf", ['Accept' => 'application/json'])->assertNotFound();
        $this->get('/api/prescriptions/99999/pdf', ['Accept' => 'application/json'])->assertNotFound();

        // Unrelated doctor gets 403 on list, create, and download (API1 / API5).
        Sanctum::actingAs($otherDoctor);
        $this->getJson("/api/patients/{$patientA->id}/prescriptions")->assertForbidden();
        $this->post("/api/patients/{$patientA->id}/prescriptions", [
            'medication' => 'Intrus',
            'instructions' => 'Intrus',
            'pdf' => UploadedFile::fake()->createWithContent('ord.pdf', self::MINIMAL_VALID_PDF),
        ], ['Accept' => 'application/json'])->assertForbidden();
        $this->get("/api/prescriptions/{$prescriptionId}/pdf", ['Accept' => 'application/json'])->assertForbidden();

        // Secretary and Admin get 403 on all prescription endpoints.
        foreach ([$secretary, $admin] as $staff) {
            Sanctum::actingAs($staff);
            $this->getJson('/api/prescriptions')->assertForbidden();
            $this->getJson("/api/patients/{$patientA->id}/prescriptions")->assertForbidden();
            $this->get("/api/prescriptions/{$prescriptionId}/pdf", ['Accept' => 'application/json'])->assertForbidden();
        }

        $this->assertDatabaseHas('medical_access_logs', [
            'actor_id' => $patientB->id,
            'patient_id' => $patientA->id,
            'resource_id' => $prescriptionId,
            'action' => 'download_pdf',
            'outcome' => MedicalAccessLog::OUTCOME_DENIED,
        ]);
    }
}
