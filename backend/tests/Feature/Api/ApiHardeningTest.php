<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ApiHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_patients_can_create_a_record_on_their_own_account(): void
    {
        foreach (['doctor', 'secretary', 'admin'] as $role) {
            Sanctum::actingAs(User::factory()->{$role}()->create());

            $this->postJson('/api/records', ['title' => 'Note'])->assertForbidden();
        }

        Sanctum::actingAs(User::factory()->patient()->create());

        $this->postJson('/api/records', ['title' => 'Note'])->assertCreated();
    }

    public function test_booking_only_accepts_the_slots_offered_by_the_clinic(): void
    {
        $doctor = User::factory()->doctor()->create();
        Sanctum::actingAs(User::factory()->patient()->create());

        $day = CarbonImmutable::now('UTC')->addDays(10);

        // Half-hours that /slots never offers are refused, even if :00 or :30.
        foreach ([[10, 0], [9, 30], [14, 0], [18, 30]] as [$hour, $minute]) {
            $this->postJson('/api/appointments', [
                'doctor_id' => $doctor->id,
                'starts_at' => $day->setTime($hour, $minute, 0)->toIso8601ZuluString(),
            ])->assertUnprocessable()->assertJsonValidationErrors(['starts_at']);
        }

        // An offered slot is still accepted.
        $this->postJson('/api/appointments', [
            'doctor_id' => $doctor->id,
            'starts_at' => $day->setTime(14, 30, 0)->toIso8601ZuluString(),
        ])->assertCreated();
    }
}
