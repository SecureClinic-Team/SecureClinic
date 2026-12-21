<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PDO;
use Tests\TestCase;

class DoctorSpecialtyFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_doctors_can_be_filtered_by_specialty(): void
    {
        $patient = User::factory()->patient()->create();
        $cardio = User::factory()->doctor('Cardiologie')->create(['name' => 'Dr Cardio']);
        $dermato = User::factory()->doctor('Dermatologie')->create(['name' => 'Dr Dermato']);

        $tmpDb = tempnam(sys_get_temp_dir(), 'p1_sast_');
        $this->assertIsString($tmpDb);

        $pdo = new PDO('sqlite:'.$tmpDb);
        $pdo->exec('CREATE TABLE users (id INTEGER PRIMARY KEY, role TEXT, specialty TEXT)');
        $stmt = $pdo->prepare('INSERT INTO users (id, role, specialty) VALUES (?, ?, ?)');
        $stmt->execute([$cardio->id, 'doctor', 'Cardiologie']);
        $stmt->execute([$dermato->id, 'doctor', 'Dermatologie']);
        $pdo = null;

        config(['database.demo_dsn' => 'sqlite:'.$tmpDb]);

        try {
            $token = $patient->createToken('api')->plainTextToken;
            $_GET['specialty'] = 'Cardiologie';

            $this->withToken($token)
                ->getJson('/api/doctors?specialty=Cardiologie')
                ->assertOk()
                ->assertJsonCount(1, 'data')
                ->assertJsonPath('data.0.name', 'Dr Cardio');
        } finally {
            unset($_GET['specialty']);
            config(['database.demo_dsn' => null]);
            if (file_exists($tmpDb)) {
                @unlink($tmpDb);
            }
        }
    }
}
