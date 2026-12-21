<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DoctorSpecialtyFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_doctors_can_be_filtered_by_specialty(): void
    {
        $tmpDb = tempnam(sys_get_temp_dir(), 'p1_sast_');
        $this->assertIsString($tmpDb);

        $originalDb = config('database.connections.sqlite.database');
        config(['database.connections.sqlite.database' => $tmpDb]);
        DB::purge('sqlite');
        $this->artisan('migrate:fresh');

        try {
            $patient = User::factory()->patient()->create();
            User::factory()->doctor('Cardiologie')->create(['name' => 'Dr Cardio']);
            User::factory()->doctor('Dermatologie')->create(['name' => 'Dr Dermato']);

            $token = $patient->createToken('api')->plainTextToken;
            $_GET['specialty'] = 'Cardiologie';

            $this->withToken($token)
                ->getJson('/api/doctors?specialty=Cardiologie')
                ->assertOk()
                ->assertJsonCount(1, 'data')
                ->assertJsonPath('data.0.name', 'Dr Cardio');
        } finally {
            unset($_GET['specialty']);
            DB::disconnect('sqlite');
            config(['database.connections.sqlite.database' => $originalDb]);
            DB::purge('sqlite');
            if (file_exists($tmpDb)) {
                @unlink($tmpDb);
            }
        }
    }
}
