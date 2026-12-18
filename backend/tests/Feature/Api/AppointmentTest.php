<?php

namespace Tests\Feature\Api;

use App\Models\Appointment;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AppointmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_appointments_and_doctors_require_authentication(): void
    {
        $this->getJson('/api/doctors')->assertUnauthorized();
        $this->getJson('/api/appointments')->assertUnauthorized();
        $this->getJson('/api/agenda')->assertUnauthorized();
        $this->getJson('/api/staff/appointments')->assertUnauthorized();
    }

    public function test_patient_can_list_doctors_and_available_slots_without_private_fields(): void
    {
        $patient = User::factory()->patient()->create();
        $doctor = User::factory()->doctor('Cardiologie')->create(['name' => 'Dr Karim Idrissi']);
        User::factory()->secretary()->create();

        Sanctum::actingAs($patient);

        $doctorsResponse = $this->getJson('/api/doctors');
        $doctorsResponse->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $doctor->id)
            ->assertJsonPath('data.0.name', 'Dr Karim Idrissi')
            ->assertJsonPath('data.0.specialty', 'Cardiologie')
            ->assertJsonMissingPath('data.0.email')
            ->assertJsonMissingPath('data.0.phone')
            ->assertJsonMissingPath('data.0.password');

        $slotsResponse = $this->getJson("/api/doctors/{$doctor->id}/slots");
        $slotsResponse->assertOk()->assertJsonCount(10, 'data');

        // Requesting slots for a non-doctor user must fail with 404.
        $this->getJson("/api/doctors/{$patient->id}/slots")->assertNotFound();
    }

    public function test_patient_can_book_appointment_and_slot_cannot_be_double_booked(): void
    {
        $patientA = User::factory()->patient()->create();
        $patientB = User::factory()->patient()->create();
        $doctor = User::factory()->doctor('Médecine générale')->create();

        Sanctum::actingAs($patientA);

        /** @var string $slot */
        $slot = $this->getJson("/api/doctors/{$doctor->id}/slots")->json('data.0');

        // Attempt mass-assignment injection of patient_id and status (API1 / API3).
        $bookResponse = $this->postJson('/api/appointments', [
            'doctor_id' => $doctor->id,
            'starts_at' => $slot,
            'patient_id' => $patientB->id,
            'status' => Appointment::STATUS_CANCELLED,
        ]);

        $bookResponse->assertCreated()
            ->assertJsonPath('data.doctor_id', $doctor->id)
            ->assertJsonPath('data.status', Appointment::STATUS_PLANNED);

        $appointmentId = (int) $bookResponse->json('data.id');
        $this->assertDatabaseHas('appointments', [
            'id' => $appointmentId,
            'patient_id' => $patientA->id,
            'doctor_id' => $doctor->id,
            'status' => Appointment::STATUS_PLANNED,
        ]);

        // Booked slot must no longer appear in available slots.
        $this->getJson("/api/doctors/{$doctor->id}/slots")->assertJsonCount(9, 'data');

        // Another patient booking the exact same slot gets 409 Conflict.
        Sanctum::actingAs($patientB);
        $this->postJson('/api/appointments', [
            'doctor_id' => $doctor->id,
            'starts_at' => $slot,
        ])->assertConflict();

        // Patient B does not see Patient A's appointments.
        $this->getJson('/api/appointments')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_booking_validation_rejects_invalid_doctor_or_slot(): void
    {
        $patient = User::factory()->patient()->create();
        $otherPatient = User::factory()->patient()->create();
        $doctor = User::factory()->doctor()->create();

        Sanctum::actingAs($patient);

        $validFuture = CarbonImmutable::now('UTC')->addDays(3)->setTime(9, 0, 0)->toIso8601ZuluString();

        // Non-doctor target rejected.
        $this->postJson('/api/appointments', [
            'doctor_id' => $otherPatient->id,
            'starts_at' => $validFuture,
        ])->assertUnprocessable()->assertJsonValidationErrors(['doctor_id']);

        // Past timestamp rejected.
        $this->postJson('/api/appointments', [
            'doctor_id' => $doctor->id,
            'starts_at' => CarbonImmutable::now('UTC')->subHours(2)->setMinute(0)->setSecond(0)->toIso8601ZuluString(),
        ])->assertUnprocessable()->assertJsonValidationErrors(['starts_at']);

        // Non-half-hour minute rejected.
        $this->postJson('/api/appointments', [
            'doctor_id' => $doctor->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(3)->setTime(9, 17, 0)->toIso8601ZuluString(),
        ])->assertUnprocessable()->assertJsonValidationErrors(['starts_at']);
    }

    public function test_patient_cancellation_enforces_24_hour_rule_and_ownership(): void
    {
        $patientA = User::factory()->patient()->create();
        $patientB = User::factory()->patient()->create();
        $doctor = User::factory()->doctor()->create();

        $futureAppointment = new Appointment([
            'doctor_id' => $doctor->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(3)->setTime(9, 0, 0),
        ]);
        $futureAppointment->patient_id = $patientA->id;
        $futureAppointment->save();

        $soonAppointment = new Appointment([
            'doctor_id' => $doctor->id,
            'starts_at' => CarbonImmutable::now('UTC')->addHours(6)->setMinute(0)->setSecond(0),
        ]);
        $soonAppointment->patient_id = $patientA->id;
        $soonAppointment->save();

        // Patient B cannot cancel Patient A's appointment (API1).
        Sanctum::actingAs($patientB);
        $this->deleteJson("/api/appointments/{$futureAppointment->id}")->assertNotFound();

        // Patient A cannot cancel less than 24 hours before start.
        Sanctum::actingAs($patientA);
        $this->deleteJson("/api/appointments/{$soonAppointment->id}")->assertUnprocessable();

        // Patient A can cancel more than 24 hours ahead.
        $this->deleteJson("/api/appointments/{$futureAppointment->id}")
            ->assertOk()
            ->assertJsonPath('data.status', Appointment::STATUS_CANCELLED);

        $futureAppointment->refresh();
        $this->assertSame($patientA->id, $futureAppointment->cancelledBy?->id);

        // Cancelling an already-cancelled appointment returns 422.
        $this->deleteJson("/api/appointments/{$futureAppointment->id}")->assertUnprocessable();
    }

    public function test_doctor_agenda_and_secretary_appointments_enforce_rbac(): void
    {
        $patient = User::factory()->patient()->create();
        $doctorA = User::factory()->doctor('Cardiologie')->create();
        $doctorB = User::factory()->doctor('Dermatologie')->create();
        $secretary = User::factory()->secretary()->create();
        $admin = User::factory()->admin()->create();

        $appointmentA = new Appointment([
            'doctor_id' => $doctorA->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(2)->setTime(9, 0, 0),
        ]);
        $appointmentA->patient_id = $patient->id;
        $appointmentA->save();

        $appointmentB = new Appointment([
            'doctor_id' => $doctorB->id,
            'starts_at' => CarbonImmutable::now('UTC')->addDays(3)->setTime(14, 30, 0),
        ]);
        $appointmentB->patient_id = $patient->id;
        $appointmentB->save();

        // Patient cannot access staff endpoints or doctor agenda (API5).
        Sanctum::actingAs($patient);
        $this->getJson('/api/agenda')->assertForbidden();
        $this->getJson('/api/staff/appointments')->assertForbidden();
        $this->deleteJson("/api/staff/appointments/{$appointmentA->id}")->assertForbidden();

        // Doctor A sees only their own appointments on /api/agenda, and cannot use secretary or patient booking routes.
        Sanctum::actingAs($doctorA);
        $this->getJson('/api/agenda')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $appointmentA->id)
            ->assertJsonPath('data.0.patient', $patient->name);
        $this->getJson('/api/staff/appointments')->assertForbidden();
        $this->deleteJson("/api/staff/appointments/{$appointmentA->id}")->assertForbidden();
        $this->getJson('/api/appointments')->assertForbidden();

        // Admin cannot access secretary/doctor appointment endpoints.
        Sanctum::actingAs($admin);
        $this->getJson('/api/agenda')->assertForbidden();
        $this->getJson('/api/staff/appointments')->assertForbidden();

        // Secretary sees all appointments and can cancel any planned appointment.
        Sanctum::actingAs($secretary);
        $this->getJson('/api/agenda')->assertForbidden();
        $this->getJson('/api/staff/appointments')->assertOk()->assertJsonCount(2, 'data');
        $this->deleteJson("/api/staff/appointments/{$appointmentB->id}")
            ->assertOk()
            ->assertJsonPath('data.status', Appointment::STATUS_CANCELLED);
        $this->deleteJson("/api/staff/appointments/{$appointmentB->id}")->assertUnprocessable();
    }
}
