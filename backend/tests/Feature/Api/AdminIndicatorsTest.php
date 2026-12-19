<?php

namespace Tests\Feature\Api;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminIndicatorsTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_request_is_rejected(): void
    {
        $this->getJson('/api/admin/indicators')
            ->assertUnauthorized();
    }

    public function test_patient_doctor_and_secretary_receive_403(): void
    {
        $nonAdmins = [
            User::factory()->patient()->create(),
            User::factory()->doctor()->withMfa()->create(),
            User::factory()->secretary()->withMfa()->create(),
        ];

        foreach ($nonAdmins as $user) {
            $token = $user->createToken('api')->plainTextToken;
            $this->app['auth']->forgetGuards();

            $this->withToken($token)
                ->getJson('/api/admin/indicators')
                ->assertForbidden();
        }
    }

    public function test_limited_mfa_setup_token_is_rejected_for_admin(): void
    {
        User::factory()->admin()->create([
            'email' => 'admin-nomfa@example.test',
            'password' => 'AdminSetupP@ss2026!',
            'mfa_enabled' => false,
        ]);

        $setupToken = $this->postJson('/api/login', [
            'email' => 'admin-nomfa@example.test',
            'password' => 'AdminSetupP@ss2026!',
        ])->assertForbidden()
            ->assertJsonPath('requires_mfa_setup', true)
            ->json('setup_token');

        $this->app['auth']->forgetGuards();

        $this->withToken($setupToken)
            ->getJson('/api/admin/indicators')
            ->assertForbidden();
    }

    public function test_admin_receives_aggregated_indicators_without_personal_data(): void
    {
        $now = now();

        $admin = User::factory()->admin()->withMfa()->create([
            'name' => 'Admin Confidential',
            'email' => 'admin-secret@example.test',
        ]);
        User::factory()->doctor()->withMfa()->create([
            'name' => 'Doctor Confidential',
            'email' => 'doctor-secret@example.test',
        ]);
        User::factory()->secretary()->create([
            'name' => 'Secretary Locked',
            'email' => 'secretary-secret@example.test',
            'mfa_enabled' => false,
            'locked_until' => $now->copy()->addMinutes(10),
        ]);

        // Les patients ne doivent pas influencer mfa_coverage (calculé uniquement sur le personnel).
        User::factory()->patient()->withMfa()->create([
            'email' => 'patient-mfa@example.test',
            'locked_until' => $now->copy()->subMinutes(5), // verrou expiré : ne doit pas compter
        ]);
        User::factory()->patient()->create([
            'email' => 'patient-locked@example.test',
            'locked_until' => $now->copy()->addMinutes(15), // verrou actif : doit compter
        ]);

        // 2 échecs de connexion dans les dernières 24 h
        AuditLog::factory()->create([
            'user_id' => $admin->id,
            'event_type' => AuditLog::EVENT_LOGIN_FAILED,
            'ip_address' => '203.0.113.10',
            'created_at' => $now->copy()->subHour(),
        ]);
        AuditLog::factory()->create([
            'user_id' => null,
            'event_type' => AuditLog::EVENT_LOGIN_FAILED,
            'ip_address' => '203.0.113.11',
            'created_at' => $now->copy()->subHours(23),
        ]);

        // 1 échec de connexion vieux de 26 h (hors fenêtre 24 h)
        AuditLog::factory()->create([
            'user_id' => null,
            'event_type' => AuditLog::EVENT_LOGIN_FAILED,
            'ip_address' => '203.0.113.12',
            'created_at' => $now->copy()->subHours(26),
        ]);

        // 3 autres événements dans les dernières 24 h
        AuditLog::factory()->create([
            'user_id' => $admin->id,
            'event_type' => AuditLog::EVENT_LOGIN_SUCCESS,
            'ip_address' => '203.0.113.13',
            'created_at' => $now->copy()->subMinutes(30),
        ]);
        AuditLog::factory()->create([
            'user_id' => $admin->id,
            'event_type' => AuditLog::EVENT_MFA_ENABLED,
            'ip_address' => '203.0.113.14',
            'created_at' => $now->copy()->subHours(2),
        ]);
        AuditLog::factory()->create([
            'user_id' => $admin->id,
            'event_type' => AuditLog::EVENT_REGISTER,
            'ip_address' => '203.0.113.15',
            'created_at' => $now->copy()->subHours(4),
        ]);

        // 1 autre événement vieux de 48 h (hors fenêtre 24 h)
        AuditLog::factory()->create([
            'user_id' => $admin->id,
            'event_type' => AuditLog::EVENT_LOGIN_SUCCESS,
            'ip_address' => '203.0.113.16',
            'created_at' => $now->copy()->subHours(48),
        ]);

        $token = $admin->createToken('api')->plainTextToken;

        $response = $this->withToken($token)
            ->getJson('/api/admin/indicators');

        $response->assertOk()
            ->assertExactJson([
                'data' => [
                    'failed_logins_24h' => 2,
                    'locked_accounts' => 2,
                    'mfa_coverage' => 67, // 2 membres du personnel sur 3 avec MFA
                    'audit_events_24h' => 5,
                ],
            ]);

        $data = $response->json('data');
        $this->assertIsInt($data['failed_logins_24h']);
        $this->assertIsInt($data['locked_accounts']);
        $this->assertIsInt($data['mfa_coverage']);
        $this->assertIsInt($data['audit_events_24h']);

        // Aucun email, nom ni IP dans la réponse
        $rawBody = (string) $response->getContent();
        $this->assertStringNotContainsString('admin-secret@example.test', $rawBody);
        $this->assertStringNotContainsString('Admin Confidential', $rawBody);
        $this->assertStringNotContainsString('203.0.113.', $rawBody);
    }
}
