<?php

namespace Tests\Feature\Api;

use App\Models\AuditLog;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuditLogTest extends TestCase
{
    use RefreshDatabase;

    private AuditService $auditService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->auditService = new AuditService();
    }

    /**
     * Test que la connexion réussie est auditée
     */
    public function test_successful_login_is_audited(): void
    {
        $user = User::factory()->patient()->create([
            'email' => 'test@example.test',
            'password' => 'UniqueTestP@ss2026!XyZ',
        ]);

        $this->postJson('/api/login', [
            'email' => 'test@example.test',
            'password' => 'UniqueTestP@ss2026!XyZ',
        ])->assertOk();

        // Vérifier que le log existe
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'event_type' => AuditLog::EVENT_LOGIN_SUCCESS,
            'status' => 'success',
            'severity' => 'info',
        ]);

        $log = AuditLog::where('event_type', AuditLog::EVENT_LOGIN_SUCCESS)->first();
        $this->assertStringContainsString($user->email, $log->description);
        $this->assertNotNull($log->ip_address);
    }

    /**
     * Test que l'échec de connexion est audité
     */
    public function test_failed_login_is_audited(): void
    {
        User::factory()->patient()->create([
            'email' => 'test@example.test',
            'password' => 'correct-password',
        ]);

        $this->postJson('/api/login', [
            'email' => 'test@example.test',
            'password' => 'wrong-password',
        ])->assertUnauthorized();

        // Vérifier que le log existe
        $this->assertDatabaseHas('audit_logs', [
            'event_type' => AuditLog::EVENT_LOGIN_FAILED,
            'status' => 'failed',
            'severity' => 'warning',
        ]);

        $log = AuditLog::where('event_type', AuditLog::EVENT_LOGIN_FAILED)->first();
        $this->assertStringContainsString('test@example.test', $log->description);
    }

    /**
     * Test que l'inscription est auditée
     */
    public function test_registration_is_audited(): void
    {
        $this->postJson('/api/register', [
            'name' => 'New User',
            'email' => 'new@example.test',
            'password' => 'UniqueTestP@ss2026!XyZ',
            'password_confirmation' => 'UniqueTestP@ss2026!XyZ',
        ])->assertCreated();

        // Vérifier que le log existe
        $this->assertDatabaseHas('audit_logs', [
            'event_type' => AuditLog::EVENT_REGISTER,
            'severity' => 'info',
        ]);

        $log = AuditLog::where('event_type', AuditLog::EVENT_REGISTER)->first();
        $this->assertStringContainsString('new@example.test', $log->description);
        $this->assertArrayHasKey('email', $log->new_values);
        $this->assertArrayHasKey('role', $log->new_values);
        $this->assertEquals('patient', $log->new_values['role']);
    }

    /**
     * Test que l'activation MFA est auditée
     */
    public function test_mfa_enablement_is_audited(): void
    {
        $user = User::factory()->patient()->create();

        // Setup MFA
        $setupResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/setup');

        $secret = $setupResponse->json('secret');
        $totpService = app(\App\Services\TotpService::class);
        $validCode = $totpService->getCurrentCode($secret);

        // Activer MFA
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/enable', ['code' => $validCode])
            ->assertOk();

        // Vérifier que le log existe
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'event_type' => AuditLog::EVENT_MFA_ENABLED,
            'severity' => 'info',
        ]);
    }

    /**
     * Test que la désactivation MFA est auditée
     */
    public function test_mfa_disablement_is_audited(): void
    {
        $totpService = app(\App\Services\TotpService::class);
        $secret = $totpService->generateSecret();
        
        $patient = User::factory()->patient()->create([
            'mfa_secret' => $secret,
            'mfa_enabled' => true,
        ]);

        $validCode = $totpService->getCurrentCode($secret);

        // Désactiver MFA
        $this->actingAs($patient, 'sanctum')
            ->postJson('/api/mfa/disable', ['code' => $validCode])
            ->assertOk();

        // Vérifier que le log existe
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $patient->id,
            'event_type' => AuditLog::EVENT_MFA_DISABLED,
            'severity' => 'warning',
        ]);
    }

    /**
     * Test que le verrouillage de compte est audité
     */
    public function test_account_lockout_is_audited(): void
    {
        $user = User::factory()->patient()->create([
            'email' => 'test@example.test',
            'password' => 'correct-password',
        ]);

        // Faire 5 tentatives échouées
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', [
                'email' => 'test@example.test',
                'password' => 'wrong-password',
            ]);
        }

        // Vérifier que le verrouillage est audité
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'event_type' => AuditLog::EVENT_ACCOUNT_LOCKED,
            'severity' => 'critical',
        ]);

        $log = AuditLog::where('event_type', AuditLog::EVENT_ACCOUNT_LOCKED)->first();
        $this->assertArrayHasKey('locked_until', $log->new_values);
        $this->assertArrayHasKey('failed_login_attempts', $log->new_values);
    }

    /**
     * Test que l'échec de code MFA est audité
     */
    public function test_mfa_failed_is_audited(): void
    {
        $totpService = app(\App\Services\TotpService::class);
        $secret = $totpService->generateSecret();
        
        $user = User::factory()->patient()->create([
            'email' => 'mfa@example.test',
            'password' => 'password123',
            'mfa_secret' => $secret,
            'mfa_enabled' => true,
        ]);

        // Tenter de se connecter avec un code invalide
        $this->postJson('/api/login', [
            'email' => 'mfa@example.test',
            'password' => 'password123',
            'mfa_code' => '000000',
        ])->assertUnauthorized();

        // Vérifier que l'échec MFA est audité
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'event_type' => AuditLog::EVENT_MFA_FAILED,
            'status' => 'failed',
            'severity' => 'warning',
        ]);
    }

    /**
     * Test que les logs contiennent l'IP et le User-Agent
     */
    public function test_audit_logs_contain_context_information(): void
    {
        $user = User::factory()->patient()->create([
            'email' => 'test@example.test',
            'password' => 'password123',
        ]);

        $this->withHeaders([
            'User-Agent' => 'Test Browser/1.0',
        ])->postJson('/api/login', [
            'email' => 'test@example.test',
            'password' => 'password123',
        ]);

        $log = AuditLog::where('event_type', AuditLog::EVENT_LOGIN_SUCCESS)->first();
        
        $this->assertNotNull($log->ip_address);
        $this->assertNotNull($log->user_agent);
        $this->assertNotNull($log->url);
        $this->assertNotNull($log->http_method);
        $this->assertEquals('POST', $log->http_method);
    }

    /**
     * Test des scopes du modèle AuditLog
     */
    public function test_audit_log_scopes_work_correctly(): void
    {
        $user1 = User::factory()->patient()->create();
        $user2 = User::factory()->doctor()->create();

        // Créer des logs pour différents utilisateurs
        $this->auditService->logLoginSuccess($user1);
        $this->auditService->logLoginSuccess($user2);
        $this->auditService->logAccountLocked($user1);

        // Test scope byUser
        $user1Logs = AuditLog::byUser($user1->id)->get();
        $this->assertCount(2, $user1Logs);

        // Test scope critical
        $criticalLogs = AuditLog::critical()->get();
        $this->assertCount(1, $criticalLogs);

        // Test scope byEventType
        $loginLogs = AuditLog::byEventType(AuditLog::EVENT_LOGIN_SUCCESS)->get();
        $this->assertCount(2, $loginLogs);
    }

    /**
     * Test que les valeurs sensibles sont nettoyées
     */
    public function test_sensitive_values_are_sanitized(): void
    {
        $user = User::factory()->patient()->create();

        // Logger avec des valeurs sensibles
        $log = $this->auditService->log(
            'test.event',
            'Test event',
            $user,
            null,
            ['password' => 'secret123', 'name' => 'John'],
            ['token' => 'abc123', 'email' => 'test@example.test']
        );

        // Vérifier que les valeurs sensibles sont redacted
        $this->assertEquals('[REDACTED]', $log->old_values['password']);
        $this->assertEquals('[REDACTED]', $log->new_values['token']);
        
        // Vérifier que les valeurs non sensibles sont préservées
        $this->assertEquals('John', $log->old_values['name']);
        $this->assertEquals('test@example.test', $log->new_values['email']);
    }

    /**
     * Test que les logs sont en append-only (pas de updated_at)
     */
    public function test_audit_logs_are_append_only(): void
    {
        $user = User::factory()->patient()->create();
        
        $log = $this->auditService->logLoginSuccess($user);
        
        $this->assertNotNull($log->created_at);
        $this->assertNull($log->updated_at);
    }

    /**
     * Test de récupération des logs d'un utilisateur
     */
    public function test_can_retrieve_user_logs(): void
    {
        $user = User::factory()->patient()->create();

        // Créer plusieurs logs
        $this->auditService->logLoginSuccess($user);
        $this->auditService->logLoginSuccess($user);
        $this->auditService->logLoginSuccess($user);

        $logs = $this->auditService->getUserLogs($user, 10);

        $this->assertCount(3, $logs);
        $this->assertEquals($user->id, $logs->first()->user_id);
    }

    /**
     * Test de récupération des logs critiques
     */
    public function test_can_retrieve_critical_logs(): void
    {
        $user = User::factory()->patient()->create();

        $this->auditService->logLoginSuccess($user); // info
        $this->auditService->logAccountLocked($user); // critical

        $criticalLogs = $this->auditService->getCriticalLogs(7);

        $this->assertCount(1, $criticalLogs);
        $this->assertEquals('critical', $criticalLogs->first()->severity);
    }
}
