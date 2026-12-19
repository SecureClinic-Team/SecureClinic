<?php

namespace Tests\Feature\Api;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminUserControllerTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test que seul un admin peut accéder aux endpoints
     */
    public function test_only_admin_can_access_admin_endpoints(): void
    {
        $patient = User::factory()->patient()->create();
        $doctor = User::factory()->doctor()->create();

        // Patient ne peut pas accéder
        $this->actingAs($patient, 'sanctum')
            ->getJson('/api/admin/users')
            ->assertStatus(403)
            ->assertJsonPath('message', 'Action non autorisée. Rôle administrateur requis.');

        // Doctor ne peut pas accéder
        $this->actingAs($doctor, 'sanctum')
            ->getJson('/api/admin/users')
            ->assertStatus(403);
    }

    /**
     * Test que l'admin peut lister les utilisateurs
     */
    public function test_admin_can_list_users(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->count(5)->create();

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/users');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'name', 'email', 'role'],
                ],
                'links',
                'meta',
            ]);
    }

    /**
     * Test que l'admin peut voir un utilisateur spécifique
     */
    public function test_admin_can_view_specific_user(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->patient()->create();

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson("/api/admin/users/{$user->id}");

        $response->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonPath('email', $user->email)
            ->assertJsonPath('role', 'patient')
            ->assertJsonStructure([
                'id',
                'name',
                'email',
                'role',
                'mfa_enabled',
                'failed_login_attempts',
                'locked_until',
                'created_at',
                'updated_at',
            ]);
    }

    /**
     * Test que l'admin peut créer un nouvel utilisateur
     */
    public function test_admin_can_create_user(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users', [
                'name' => 'Dr. New Doctor',
                'email' => 'newdoctor@example.test',
                'password' => 'SecureP@ssw0rd123!',
                'password_confirmation' => 'SecureP@ssw0rd123!',
                'role' => 'doctor',
            ]);

        $response->assertCreated()
            ->assertJsonPath('user.email', 'newdoctor@example.test')
            ->assertJsonPath('user.role', 'doctor');

        // Vérifier que l'utilisateur est créé
        $this->assertDatabaseHas('users', [
            'email' => 'newdoctor@example.test',
            'role' => 'doctor',
        ]);

        // Vérifier que la création est auditée
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'event_type' => 'user.created',
            'severity' => 'warning',
        ]);
    }

    /**
     * Test que l'admin peut mettre à jour un utilisateur
     */
    public function test_admin_can_update_user(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->patient()->create(['name' => 'Old Name']);

        $response = $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/admin/users/{$user->id}", [
                'name' => 'New Name',
            ]);

        $response->assertOk()
            ->assertJsonPath('user.name', 'New Name');

        // Vérifier que l'utilisateur est mis à jour
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'New Name',
        ]);

        // Vérifier que la modification est auditée
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'event_type' => 'user.updated',
        ]);
    }

    /**
     * Test que le changement de rôle est audité séparément
     */
    public function test_role_change_is_audited_separately(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->patient()->create();

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/admin/users/{$user->id}", [
                'role' => 'doctor',
            ]);

        // Vérifier que le changement de rôle est audité
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'event_type' => AuditLog::EVENT_ROLE_CHANGED,
            'severity' => 'critical',
        ]);

        $log = AuditLog::where('event_type', AuditLog::EVENT_ROLE_CHANGED)->first();
        $this->assertEquals('patient', $log->old_values['role']);
        $this->assertEquals('doctor', $log->new_values['role']);
    }

    /**
     * Test que l'admin peut supprimer un utilisateur
     */
    public function test_admin_can_delete_user(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->patient()->create(['email' => 'todelete@example.test']);

        $response = $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/users/{$user->id}");

        $response->assertOk()
            ->assertJsonPath('message', 'Utilisateur supprimé avec succès.');

        // Vérifier que l'utilisateur est supprimé
        $this->assertDatabaseMissing('users', [
            'id' => $user->id,
        ]);

        // Vérifier que la suppression est auditée
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'event_type' => 'user.deleted',
            'severity' => 'critical',
        ]);
    }

    /**
     * Test que l'admin ne peut pas se supprimer lui-même
     */
    public function test_admin_cannot_delete_themselves(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/users/{$admin->id}");

        $response->assertStatus(400)
            ->assertJsonPath('message', 'Vous ne pouvez pas supprimer votre propre compte.');

        // Vérifier que l'admin existe toujours
        $this->assertDatabaseHas('users', [
            'id' => $admin->id,
        ]);
    }

    /**
     * Test que l'admin peut déverrouiller un compte
     */
    public function test_admin_can_unlock_account(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->locked()->create();

        $this->assertTrue($user->isLocked());

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$user->id}/unlock");

        $response->assertOk()
            ->assertJsonPath('message', 'Compte déverrouillé avec succès.');

        // Vérifier que le compte est déverrouillé
        $user->refresh();
        $this->assertFalse($user->isLocked());
        $this->assertEquals(0, $user->failed_login_attempts);

        // Vérifier que le déverrouillage est audité
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'event_type' => 'account.unlocked',
            'severity' => 'warning',
        ]);
    }

    /**
     * Test qu'on ne peut pas déverrouiller un compte qui n'est pas verrouillé
     */
    public function test_cannot_unlock_already_unlocked_account(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->patient()->create();

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$user->id}/unlock");

        $response->assertStatus(400)
            ->assertJsonPath('message', 'Ce compte n\'est pas verrouillé.');
    }

    /**
     * Test que l'admin peut forcer l'activation MFA
     */
    public function test_admin_can_force_mfa_for_staff(): void
    {
        $admin = User::factory()->admin()->create();
        $doctor = User::factory()->doctor()->create(['mfa_enabled' => false]);

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$doctor->id}/force-mfa");

        $response->assertOk()
            ->assertJsonPath('user.mfa_required', true);

        // Vérifier que l'action est auditée
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'event_type' => 'mfa.forced',
            'severity' => 'warning',
        ]);
    }

    /**
     * Test que MFA ne peut être forcé que pour le personnel
     */
    public function test_mfa_can_only_be_forced_for_staff(): void
    {
        $admin = User::factory()->admin()->create();
        $patient = User::factory()->patient()->create();

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$patient->id}/force-mfa");

        $response->assertStatus(400)
            ->assertJsonPath('message', 'MFA ne peut être forcé que pour le personnel médical.');
    }

    /**
     * Test que l'admin peut réinitialiser le mot de passe
     */
    public function test_admin_can_reset_user_password(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->patient()->create();

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$user->id}/reset-password");

        $response->assertOk()
            ->assertJsonStructure([
                'message',
                'temporary_password',
                'warning',
            ]);

        $tempPassword = $response->json('temporary_password');

        // Vérifier que le mot de passe temporaire est sécurisé (16 caractères minimum)
        $this->assertGreaterThanOrEqual(16, strlen($tempPassword));

        // Vérifier que la réinitialisation est auditée
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'event_type' => 'password.reset_by_admin',
            'severity' => 'critical',
        ]);

        // Vérifier que le nouveau mot de passe fonctionne
        $user->refresh();
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check($tempPassword, $user->password));
    }

    /**
     * Test de validation lors de la création d'utilisateur
     */
    public function test_user_creation_validates_input(): void
    {
        $admin = User::factory()->admin()->create();

        // Email invalide
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users', [
                'name' => 'Test User',
                'email' => 'invalid-email',
                'password' => 'SecureP@ssw0rd123!',
                'password_confirmation' => 'SecureP@ssw0rd123!',
                'role' => 'doctor',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        // Rôle invalide
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users', [
                'name' => 'Test User',
                'email' => 'test@example.test',
                'password' => 'SecureP@ssw0rd123!',
                'password_confirmation' => 'SecureP@ssw0rd123!',
                'role' => 'invalid_role',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['role']);

        // Mot de passe faible
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users', [
                'name' => 'Test User',
                'email' => 'test@example.test',
                'password' => 'weak',
                'password_confirmation' => 'weak',
                'role' => 'doctor',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    /**
     * Test de pagination sur la liste des utilisateurs
     */
    public function test_user_list_supports_pagination(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->count(25)->create();

        // Page 1
        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/users?per_page=10');

        $response->assertOk()
            ->assertJsonCount(10, 'data');

        // Page 2
        $response2 = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/users?per_page=10&page=2');

        $response2->assertOk()
            ->assertJsonCount(10, 'data');
    }

    /**
     * Test que les mots de passe ne sont jamais exposés
     */
    public function test_passwords_are_never_exposed_in_admin_endpoints(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->patient()->create();

        // Liste
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/users')
            ->assertOk()
            ->assertJsonMissing(['password']);

        // Détails
        $this->actingAs($admin, 'sanctum')
            ->getJson("/api/admin/users/{$user->id}")
            ->assertOk()
            ->assertJsonMissingPath('password');
    }
}
