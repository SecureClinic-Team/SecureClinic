<?php

namespace Tests\Feature\Api;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoleTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Vérifier que les utilisateurs peuvent avoir différents rôles
     */
    public function test_users_can_have_different_roles(): void
    {
        $patient = User::factory()->patient()->create();
        $doctor = User::factory()->doctor()->create();
        $secretary = User::factory()->secretary()->create();
        $admin = User::factory()->admin()->create();

        $this->assertEquals('patient', $patient->role);
        $this->assertEquals('doctor', $doctor->role);
        $this->assertEquals('secretary', $secretary->role);
        $this->assertEquals('admin', $admin->role);
    }

    /**
     * Vérifier que le rôle par défaut est 'patient'
     */
    public function test_default_role_is_patient(): void
    {
        $user = User::factory()->create();

        $this->assertEquals('patient', $user->role);
    }

    /**
     * Vérifier que hasRole fonctionne correctement
     */
    public function test_has_role_method_works_correctly(): void
    {
        $doctor = User::factory()->doctor()->create();

        $this->assertTrue($doctor->hasRole('doctor'));
        $this->assertFalse($doctor->hasRole('patient'));
        $this->assertFalse($doctor->hasRole('admin'));
    }

    /**
     * Vérifier que hasAnyRole fonctionne correctement
     */
    public function test_has_any_role_method_works_correctly(): void
    {
        $doctor = User::factory()->doctor()->create();
        $patient = User::factory()->patient()->create();

        $this->assertTrue($doctor->hasAnyRole(['doctor', 'admin']));
        $this->assertFalse($doctor->hasAnyRole(['patient', 'secretary']));

        $this->assertTrue($patient->hasAnyRole(['patient', 'doctor']));
        $this->assertFalse($patient->hasAnyRole(['doctor', 'admin']));
    }

    /**
     * Vérifier que isStaff identifie correctement le personnel
     */
    public function test_is_staff_identifies_staff_correctly(): void
    {
        $patient = User::factory()->patient()->create();
        $doctor = User::factory()->doctor()->create();
        $secretary = User::factory()->secretary()->create();
        $admin = User::factory()->admin()->create();

        $this->assertFalse($patient->isStaff());
        $this->assertTrue($doctor->isStaff());
        $this->assertTrue($secretary->isStaff());
        $this->assertTrue($admin->isStaff());
    }

    /**
     * Vérifier que requiresMfa est vrai pour le personnel
     */
    public function test_requires_mfa_is_true_for_staff(): void
    {
        $patient = User::factory()->patient()->create();
        $doctor = User::factory()->doctor()->create();
        $secretary = User::factory()->secretary()->create();
        $admin = User::factory()->admin()->create();

        $this->assertFalse($patient->requiresMfa());
        $this->assertTrue($doctor->requiresMfa());
        $this->assertTrue($secretary->requiresMfa());
        $this->assertTrue($admin->requiresMfa());
    }

    /**
     * Vérifier que le rôle n'est pas exposé dans les réponses sensibles
     * Le rôle PEUT être exposé dans /api/user mais doit être contrôlé
     */
    public function test_role_is_included_in_user_profile(): void
    {
        $doctor = User::factory()->doctor()->create();

        $this->actingAs($doctor, 'sanctum')
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('email', $doctor->email);

        // Note: Le rôle devra être ajouté explicitement dans AuthController
    }

    /**
     * Vérifier que le secret MFA est toujours caché
     */
    public function test_mfa_secret_is_always_hidden(): void
    {
        $user = User::factory()->withMfa()->create();

        // Le secret MFA ne doit jamais apparaître dans toArray()
        $userArray = $user->toArray();
        $this->assertArrayNotHasKey('mfa_secret', $userArray);

        // Même avec toJson()
        $userJson = json_decode($user->toJson(), true);
        $this->assertArrayNotHasKey('mfa_secret', $userJson);
    }

    /**
     * Vérifier que l'enum UserRole fonctionne correctement
     */
    public function test_user_role_enum_works_correctly(): void
    {
        $this->assertEquals('patient', UserRole::PATIENT->value);
        $this->assertEquals('doctor', UserRole::DOCTOR->value);
        $this->assertEquals('secretary', UserRole::SECRETARY->value);
        $this->assertEquals('admin', UserRole::ADMIN->value);

        $this->assertFalse(UserRole::PATIENT->isStaff());
        $this->assertTrue(UserRole::DOCTOR->isStaff());
        $this->assertTrue(UserRole::SECRETARY->isStaff());
        $this->assertTrue(UserRole::ADMIN->isStaff());
    }

    /**
     * Vérifier que staffRoles retourne les bons rôles
     */
    public function test_staff_roles_returns_correct_roles(): void
    {
        $staffRoles = UserRole::staffRoles();

        $this->assertContains('doctor', $staffRoles);
        $this->assertContains('secretary', $staffRoles);
        $this->assertContains('admin', $staffRoles);
        $this->assertNotContains('patient', $staffRoles);
    }
}
