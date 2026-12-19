<?php

namespace Tests\Feature\Api;

use App\Models\Appointment;
use App\Models\MedicalAccessLog;
use App\Models\PatientRecord;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClinicalPatientRecordTest extends TestCase
{
    use RefreshDatabase;

    public function test_patient_record_is_encrypted_at_rest_and_accesses_are_logged(): void
    {
        $patient = User::factory()->patient()->create();
        $doctor = User::factory()->doctor()->create();

        $appointment = new Appointment([
            'doctor_id' => $doctor->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(2)->setTime(9, 0, 0),
        ]);
        $appointment->patient_id = $patient->id;
        $appointment->save();

        Sanctum::actingAs($doctor);

        $secretTitle = 'Suivi cardiologique confidentiel';
        $secretDetails = 'Tension 12/8, traitement beta-bloquant fictif.';

        $createResponse = $this->postJson("/api/patients/{$patient->id}/records", [
            'title' => $secretTitle,
            'details' => $secretDetails,
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.title', $secretTitle)
            ->assertJsonPath('data.details', $secretDetails)
            ->assertJsonPath('data.doctor_id', $doctor->id);

        $recordId = (int) $createResponse->json('data.id');

        // Verify raw database row does NOT store plaintext medical data.
        /** @var object{title: string, details: string}|null $rawRow */
        $rawRow = DB::table('patient_records')->where('id', $recordId)->first();
        $this->assertNotNull($rawRow);
        $this->assertNotSame($secretTitle, $rawRow->title);
        $this->assertNotSame($secretDetails, $rawRow->details);
        $this->assertStringNotContainsString($secretTitle, $rawRow->title);
        $this->assertStringNotContainsString($secretDetails, $rawRow->details);

        // Verify patient can read the decrypted record and the access is logged.
        Sanctum::actingAs($patient);
        $this->getJson("/api/records/{$recordId}")
            ->assertOk()
            ->assertJsonPath('data.title', $secretTitle)
            ->assertJsonPath('data.details', $secretDetails);

        $this->assertDatabaseHas('medical_access_logs', [
            'actor_id' => $doctor->id,
            'patient_id' => $patient->id,
            'resource_type' => 'patient_record',
            'resource_id' => $recordId,
            'action' => 'create_patient_record',
            'outcome' => MedicalAccessLog::OUTCOME_ALLOWED,
        ]);

        $this->assertDatabaseHas('medical_access_logs', [
            'actor_id' => $patient->id,
            'patient_id' => $patient->id,
            'resource_type' => 'patient_record',
            'resource_id' => $recordId,
            'action' => 'read',
            'outcome' => MedicalAccessLog::OUTCOME_ALLOWED,
        ]);

        // Verify MedicalAccessLog is append-only (immutable).
        $log = MedicalAccessLog::query()->firstOrFail();
        $this->assertSame($doctor->id, $log->actor?->id);
        $this->assertSame($patient->id, $log->patient?->id);
        $this->assertFalse($log->update(['outcome' => MedicalAccessLog::OUTCOME_DENIED]));
        $this->assertFalse($log->delete());
    }

    public function test_doctor_and_secretary_patient_lists_enforce_scope_and_hide_medical_data(): void
    {
        $patientA = User::factory()->patient()->create(['name' => 'Alice Fictive']);
        $patientB = User::factory()->patient()->create(['name' => 'Bruno Fictif']);
        $doctorA = User::factory()->doctor()->create();
        $secretary = User::factory()->secretary()->create();
        $admin = User::factory()->admin()->create();

        $appointment = new Appointment([
            'doctor_id' => $doctorA->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(2)->setTime(9, 0, 0),
        ]);
        $appointment->patient_id = $patientA->id;
        $appointment->save();

        $patientA->patientRecords()->create([
            'title' => 'Diagnostic secret',
            'details' => 'Confidentiel',
            'doctor_id' => $doctorA->id,
        ]);

        // Doctor A only sees Patient A.
        Sanctum::actingAs($doctorA);
        $this->getJson('/api/patients')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $patientA->id)
            ->assertJsonMissingPath('data.0.patient_records');

        // Secretary sees all patients with administrative fields only (API3).
        Sanctum::actingAs($secretary);
        $secResponse = $this->getJson('/api/patients');
        $secResponse->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissingPath('data.0.patient_records')
            ->assertJsonMissingPath('data.0.password');

        // Patient and Admin cannot call GET /api/patients.
        Sanctum::actingAs($patientA);
        $this->getJson('/api/patients')->assertForbidden();

        Sanctum::actingAs($admin);
        $this->getJson('/api/patients')->assertForbidden();
    }

    public function test_unauthorized_roles_and_unrelated_doctors_cannot_access_patient_records(): void
    {
        $patient = User::factory()->patient()->create();
        $treatingDoctor = User::factory()->doctor()->create();
        $otherDoctor = User::factory()->doctor()->create();
        $secretary = User::factory()->secretary()->create();
        $admin = User::factory()->admin()->create();

        $appointment = new Appointment([
            'doctor_id' => $treatingDoctor->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(2)->setTime(14, 30, 0),
        ]);
        $appointment->patient_id = $patient->id;
        $appointment->save();

        $patient->patientRecords()->create([
            'title' => 'Bilan sanguin',
            'details' => null,
            'doctor_id' => $treatingDoctor->id,
        ]);

        // Treating doctor can read records.
        Sanctum::actingAs($treatingDoctor);
        $this->getJson("/api/patients/{$patient->id}/records")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.details', null);

        // Unrelated doctor gets 403 on read & write (API1 / API5), logged as denied.
        Sanctum::actingAs($otherDoctor);
        $this->getJson("/api/patients/{$patient->id}/records")->assertForbidden();
        $this->postJson("/api/patients/{$patient->id}/records", ['title' => 'Intrus'])->assertForbidden();

        // Secretary gets 403 on read & write (API5).
        Sanctum::actingAs($secretary);
        $this->getJson("/api/patients/{$patient->id}/records")->assertForbidden();
        $this->postJson("/api/patients/{$patient->id}/records", ['title' => 'Intrus'])->assertForbidden();

        // Admin gets 403 on clinical records, but can audit medical access logs.
        Sanctum::actingAs($admin);
        $this->getJson("/api/patients/{$patient->id}/records")->assertForbidden();
        $this->getJson('/api/medical-access-logs')->assertOk();

        // Non-admins cannot read medical access logs.
        Sanctum::actingAs($patient);
        $this->getJson('/api/medical-access-logs')->assertForbidden();

        // Denied access by unrelated doctor was logged.
        $this->assertDatabaseHas('medical_access_logs', [
            'actor_id' => $otherDoctor->id,
            'patient_id' => $patient->id,
            'action' => 'list_patient_records',
            'outcome' => MedicalAccessLog::OUTCOME_DENIED,
        ]);

        // Record belongs to patient via relation.
        $record = PatientRecord::query()->firstOrFail();
        $this->assertSame($patient->id, $record->user->id);
    }
}
