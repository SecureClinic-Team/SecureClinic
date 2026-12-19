<?php

namespace Tests\Feature\Api;

use App\Models\Appointment;
use App\Models\Prescription;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    private const VALID_PDF = "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n";

    public function test_api_errors_return_generic_json_without_leaking_model_names(): void
    {
        $this->get('/api/doctors')
            ->assertUnauthorized()
            ->assertExactJson(['message' => 'Authentification requise.']);

        $patient = User::factory()->patient()->create();
        Sanctum::actingAs($patient);

        $this->get('/api/agenda')
            ->assertForbidden()
            ->assertExactJson(['message' => 'Accès refusé.']);

        $notFound = $this->get('/api/doctors/999999/slots');
        $notFound->assertNotFound()
            ->assertExactJson(['message' => 'Ressource introuvable.']);
        $this->assertStringNotContainsString('App\\Models', (string) $notFound->getContent());

        $this->get('/api/patients/999999/records')
            ->assertNotFound()
            ->assertExactJson(['message' => 'Ressource introuvable.']);
    }

    public function test_list_endpoints_enforce_bounded_pagination(): void
    {
        $patient = User::factory()->patient()->create();
        User::factory()->doctor()->count(6)->create();

        Sanctum::actingAs($patient);

        $this->getJson('/api/doctors?per_page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.total', 6);

        // Excessive per_page is clamped to 50 (OWASP API4).
        $this->getJson('/api/doctors?per_page=99999')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 50);

        // Invalid non-positive per_page falls back to default 20.
        $this->getJson('/api/doctors?per_page=-10')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 20);
    }

    public function test_booking_enforces_active_quota_and_database_partial_unique_index(): void
    {
        $patientA = User::factory()->patient()->create();
        $patientB = User::factory()->patient()->create();
        $doctor = User::factory()->doctor()->create();

        Sanctum::actingAs($patientA);

        /** @var list<string> $slots */
        $slots = $this->getJson("/api/doctors/{$doctor->id}/slots")->json('data');

        $firstAppointmentId = null;
        for ($i = 0; $i < Appointment::MAX_ACTIVE_PER_PATIENT; $i++) {
            $res = $this->postJson('/api/appointments', [
                'doctor_id' => $doctor->id,
                'starts_at' => $slots[$i],
            ])->assertCreated();

            if ($i === 0) {
                $firstAppointmentId = (int) $res->json('data.id');
            }
        }

        // 6th active appointment is refused (OWASP API6).
        $this->postJson('/api/appointments', [
            'doctor_id' => $doctor->id,
            'starts_at' => $slots[Appointment::MAX_ACTIVE_PER_PATIENT],
        ])->assertUnprocessable();

        // Direct duplicate insert at the DB level is rejected by the partial unique index.
        $duplicate = new Appointment([
            'doctor_id' => $doctor->id,
            'starts_at' => CarbonImmutable::parse($slots[0])->utc(),
        ]);
        $duplicate->patient_id = $patientB->id;
        $duplicate->status = Appointment::STATUS_PLANNED;

        $uniqueRejected = false;
        try {
            $duplicate->save();
        } catch (UniqueConstraintViolationException) {
            $uniqueRejected = true;
        }
        $this->assertTrue($uniqueRejected);

        // Cancelling the first slot frees it for another patient (partial index WHERE status = 'planned').
        $this->deleteJson("/api/appointments/{$firstAppointmentId}")->assertOk();

        Sanctum::actingAs($patientB);
        $this->postJson('/api/appointments', [
            'doctor_id' => $doctor->id,
            'starts_at' => $slots[0],
        ])->assertCreated();
    }

    public function test_pdf_is_encrypted_on_disk_rejects_active_content_and_detects_tampering(): void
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

        // Active JavaScript / OpenAction / EmbeddedFile PDFs must be rejected (ASVS V12.2).
        $jsPdf = UploadedFile::fake()->createWithContent(
            'malicious.pdf',
            "%PDF-1.4\n1 0 obj<</OpenAction<</S/JavaScript/JS(app.alert(1))>>>>endobj\n%%EOF\n",
        );

        $this->post("/api/patients/{$patient->id}/prescriptions", [
            'medication' => 'Test',
            'instructions' => 'Test',
            'pdf' => $jsPdf,
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['pdf']);

        // Valid PDF is encrypted on disk (.pdf.enc) and decrypted transparently on download.
        $validPdf = UploadedFile::fake()->createWithContent('clean.pdf', self::VALID_PDF);
        $created = $this->post("/api/patients/{$patient->id}/prescriptions", [
            'medication' => 'Amoxicilline 1 g',
            'instructions' => 'Matin et soir pendant 6 jours.',
            'pdf' => $validPdf,
        ], ['Accept' => 'application/json'])->assertCreated();

        $prescription = Prescription::query()->findOrFail((int) $created->json('data.id'));
        $this->assertStringEndsWith('.pdf.enc', $prescription->pdf_path);

        $rawDiskBytes = Storage::disk('local')->get($prescription->pdf_path);
        $this->assertIsString($rawDiskBytes);
        $this->assertStringNotContainsString('%PDF-', $rawDiskBytes);
        $this->assertStringNotContainsString('%%EOF', $rawDiskBytes);

        // SHA-256 mismatch on valid ciphertext is rejected (OWASP A08).
        $originalCiphertext = $rawDiskBytes;
        $prescription->update(['pdf_sha256' => str_repeat('0', 64)]);

        Sanctum::actingAs($patient);
        $this->get("/api/prescriptions/{$prescription->id}/pdf", ['Accept' => 'application/json'])
            ->assertStatus(500);

        // Corrupted ciphertext triggers DecryptException -> 500 without serving corrupted bytes.
        $prescription->update(['pdf_sha256' => hash('sha256', self::VALID_PDF)]);
        Storage::disk('local')->put($prescription->pdf_path, 'corrupted-ciphertext');

        $this->get("/api/prescriptions/{$prescription->id}/pdf", ['Accept' => 'application/json'])
            ->assertStatus(500);

        // Restoring original ciphertext allows download again.
        Storage::disk('local')->put($prescription->pdf_path, $originalCiphertext);
        $this->get("/api/prescriptions/{$prescription->id}/pdf")->assertOk();
    }
}
