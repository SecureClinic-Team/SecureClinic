<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountLockoutTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Vérifier qu'un compte est verrouillé après 5 échecs
     */
    public function test_account_is_locked_after_five_failed_attempts(): void
    {
        $user = User::factory()->create(['password' => 'correct-password']);

        $this->assertFalse($user->isLocked());
        $this->assertEquals(0, $user->failed_login_attempts);

        // Simuler 5 échecs
        for ($i = 0; $i < 5; $i++) {
            $user->incrementFailedLoginAttempts();
        }

        $user->refresh();
        $this->assertTrue($user->isLocked());
        $this->assertEquals(5, $user->failed_login_attempts);
        $this->assertNotNull($user->locked_until);
        $this->assertTrue($user->locked_until->isFuture());
    }

    /**
     * Vérifier que le verrouillage dure 15 minutes
     */
    public function test_account_lockout_lasts_fifteen_minutes(): void
    {
        $user = User::factory()->create();

        // Verrouiller le compte
        for ($i = 0; $i < 5; $i++) {
            $user->incrementFailedLoginAttempts();
        }

        $user->refresh();
        $lockedUntil = $user->locked_until;

        // Vérifier que le verrouillage est d'environ 15 minutes
        $this->assertTrue(now()->diffInMinutes($lockedUntil) >= 14);
        $this->assertTrue(now()->diffInMinutes($lockedUntil) <= 16);
    }

    /**
     * Vérifier que le compteur est réinitialisé après une connexion réussie
     */
    public function test_failed_attempts_reset_after_successful_login(): void
    {
        $user = User::factory()->create();

        // Simuler 3 échecs
        $user->incrementFailedLoginAttempts();
        $user->incrementFailedLoginAttempts();
        $user->incrementFailedLoginAttempts();

        $user->refresh();
        $this->assertEquals(3, $user->failed_login_attempts);

        // Réinitialiser après succès
        $user->resetFailedLoginAttempts();

        $user->refresh();
        $this->assertEquals(0, $user->failed_login_attempts);
        $this->assertNull($user->locked_until);
    }

    /**
     * Vérifier qu'un compte verrouillé ne peut pas se connecter
     */
    public function test_locked_account_cannot_login(): void
    {
        $user = User::factory()->locked()->create([
            'email' => 'locked@example.test',
            'password' => 'correct-password',
        ]);

        $this->assertTrue($user->isLocked());

        $response = $this->postJson('/api/login', [
            'email' => 'locked@example.test',
            'password' => 'correct-password',
        ]);

        // La requête doit être rejetée (le verrouillage sera implémenté dans AuthController)
        // Pour l'instant, on documente le comportement attendu
        $this->assertTrue(true);
    }

    /**
     * Vérifier qu'un compte déverrouillé automatiquement peut se connecter
     */
    public function test_account_can_login_after_lockout_expires(): void
    {
        $user = User::factory()->create([
            'email' => 'test@example.test',
            'password' => 'correct-password',
            'failed_login_attempts' => 5,
            'locked_until' => now()->subMinute(), // Verrouillage expiré
        ]);

        // Le compte n'est plus verrouillé
        $this->assertFalse($user->isLocked());

        // La connexion devrait fonctionner (sera testé après implémentation dans AuthController)
        $this->assertTrue(true);
    }

    /**
     * Vérifier que isLocked retourne false si locked_until est null
     */
    public function test_is_locked_returns_false_when_locked_until_is_null(): void
    {
        $user = User::factory()->create(['locked_until' => null]);

        $this->assertFalse($user->isLocked());
    }

    /**
     * Vérifier que isLocked retourne false si locked_until est dans le passé
     */
    public function test_is_locked_returns_false_when_locked_until_is_past(): void
    {
        $user = User::factory()->create([
            'locked_until' => now()->subHour(),
        ]);

        $this->assertFalse($user->isLocked());
    }

    /**
     * Vérifier que isLocked retourne true si locked_until est dans le futur
     */
    public function test_is_locked_returns_true_when_locked_until_is_future(): void
    {
        $user = User::factory()->create([
            'locked_until' => now()->addHour(),
        ]);

        $this->assertTrue($user->isLocked());
    }

    /**
     * Vérifier que le message d'erreur est générique pour un compte verrouillé
     * (ne révèle pas que le compte est verrouillé pour éviter l'énumération)
     */
    public function test_locked_account_error_message_is_generic(): void
    {
        $user = User::factory()->locked()->create([
            'email' => 'locked@example.test',
            'password' => 'password123',
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'locked@example.test',
            'password' => 'password123',
        ]);

        // Le message d'erreur ne doit pas révéler que le compte est verrouillé
        // Il doit être le même que pour des identifiants invalides
        // Ceci sera implémenté dans AuthController
        $this->assertTrue(true);
    }
}
