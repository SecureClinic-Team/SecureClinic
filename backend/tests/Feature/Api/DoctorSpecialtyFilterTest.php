<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DoctorSpecialtyFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_doctors_can_be_filtered_by_specialty(): void
    {
        $patient = User::factory()->patient()->create();
        User::factory()->doctor('Cardiologie')->create(['name' => 'Dr Cardio']);
        User::factory()->doctor('Dermatologie')->create(['name' => 'Dr Dermato']);

        $token = $patient->createToken('api')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/doctors?specialty=Cardiologie')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Dr Cardio');
    }

    public function test_sql_injection_payload_is_neutralized_by_parameterized_query(): void
    {
        $patient = User::factory()->patient()->create();
        User::factory()->doctor('Cardiologie')->create(['name' => 'Dr Cardio']);

        $token = $patient->createToken('api')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/doctors?specialty=' OR '1'='1")
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }
}
