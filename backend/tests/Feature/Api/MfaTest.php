<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Services\TotpService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MfaTest extends TestCase
{
    use RefreshDatabase;

    private TotpService $totpService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->totpService = new TotpService();
    }

    /**
     * Test du statut MFA pour un patient
     */
    public function test_mfa_status_shows_correct_information_for_patient(): void
    {
        $patient = User::factory()->patient()->create();

        $response = $this->actingAs($patient, 'sanctum')
            ->getJson('/api/mfa/status');

        $response->assertOk()
            ->assertJsonPath('mfa_enabled', false)
            ->assertJsonPath('mfa_required', false)
            ->assertJsonPath('is_staff', false);
    }

    /**
     * Test du statut MFA pour le personnel
     */
    public function test_mfa_status_shows_mfa_required_for_staff(): void
    {
        $doctor = User::factory()->doctor()->create();

        $response = $this->actingAs($doctor, 'sanctum')
            ->getJson('/api/mfa/status');

        $response->assertOk()
            ->assertJsonPath('mfa_enabled', false)
            ->assertJsonPath('mfa_required', true)
            ->assertJsonPath('is_staff', true);
    }

    /**
     * Test de la configuration MFA (génération du secret)
     */
    public function test_user_can_setup_mfa(): void
    {
        $user = User::factory()->patient()->create();

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/setup');

        $response->assertOk()
            ->assertJsonStructure([
                'message',
                'secret',
                'qr_code_url',
            ]);

        // Vérifier que le secret est stocké
        $user->refresh();
        $this->assertNotNull($user->mfa_secret);
        $this->assertFalse($user->mfa_enabled);

        // Vérifier que l'URL du QR code est correcte
        $qrCodeUrl = $response->json('qr_code_url');
        $this->assertStringStartsWith('otpauth://totp/SecureClinic:', $qrCodeUrl);
        $this->assertStringContainsString($user->email, $qrCodeUrl);
    }

    /**
     * Test qu'on ne peut pas setup MFA si déjà activé
     */
    public function test_cannot_setup_mfa_if_already_enabled(): void
    {
        $user = User::factory()->withMfa()->create();

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/setup');

        $response->assertStatus(400)
            ->assertJsonPath('message', 'MFA est déjà activé sur ce compte.');
    }

    /**
     * Test de l'activation MFA avec un code valide
     */
    public function test_user_can_enable_mfa_with_valid_code(): void
    {
        $user = User::factory()->patient()->create();

        // Setup MFA
        $setupResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/setup');

        $secret = $setupResponse->json('secret');

        // Générer un code TOTP valide
        $validCode = $this->totpService->getCurrentCode($secret);

        // Activer MFA avec le code
        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/enable', [
                'code' => $validCode,
            ]);

        $response->assertOk()
            ->assertJsonPath('message', 'MFA activé avec succès.')
            ->assertJsonPath('mfa_enabled', true);

        // Vérifier que MFA est activé
        $user->refresh();
        $this->assertTrue($user->mfa_enabled);
    }

    /**
     * Test que l'activation échoue avec un code invalide
     */
    public function test_cannot_enable_mfa_with_invalid_code(): void
    {
        $user = User::factory()->patient()->create();

        // Setup MFA
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/setup');

        // Tenter d'activer avec un code invalide
        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/enable', [
                'code' => '000000',
            ]);

        $response->assertStatus(400)
            ->assertJsonPath('message', 'Code invalide. Veuillez réessayer.');

        // Vérifier que MFA n'est pas activé
        $user->refresh();
        $this->assertFalse($user->mfa_enabled);
    }

    /**
     * Test qu'on ne peut pas activer MFA sans faire setup d'abord
     */
    public function test_cannot_enable_mfa_without_setup(): void
    {
        $user = User::factory()->patient()->create();

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/enable', [
                'code' => '123456',
            ]);

        $response->assertStatus(400)
            ->assertJsonPath('message', 'Aucune configuration MFA en attente. Appelez d\'abord POST /api/mfa/setup.');
    }

    /**
     * Test de la connexion avec MFA activé
     */
    public function test_login_with_mfa_requires_code(): void
    {
        $secret = $this->totpService->generateSecret();
        $user = User::factory()->patient()->create([
            'email' => 'mfa@example.test',
            'password' => 'password123',
            'mfa_secret' => $secret,
            'mfa_enabled' => true,
        ]);

        // Tenter de se connecter sans code MFA
        $response = $this->postJson('/api/login', [
            'email' => 'mfa@example.test',
            'password' => 'password123',
        ]);

        $response->assertStatus(403)
            ->assertJsonPath('requires_mfa_code', true)
            ->assertJsonPath('message', 'Code d\'authentification requis.');
    }

    /**
     * Test de la connexion avec MFA et code valide
     */
    public function test_login_with_mfa_succeeds_with_valid_code(): void
    {
        $secret = $this->totpService->generateSecret();
        $user = User::factory()->patient()->create([
            'email' => 'mfa@example.test',
            'password' => 'password123',
            'mfa_secret' => $secret,
            'mfa_enabled' => true,
        ]);

        $validCode = $this->totpService->getCurrentCode($secret);

        $response = $this->postJson('/api/login', [
            'email' => 'mfa@example.test',
            'password' => 'password123',
            'mfa_code' => $validCode,
        ]);

        $response->assertOk()
            ->assertJsonStructure(['token', 'user'])
            ->assertJsonPath('user.email', 'mfa@example.test')
            ->assertJsonPath('user.mfa_enabled', true);
    }

    /**
     * Test que la connexion échoue avec un code MFA invalide
     */
    public function test_login_with_mfa_fails_with_invalid_code(): void
    {
        $secret = $this->totpService->generateSecret();
        $user = User::factory()->patient()->create([
            'email' => 'mfa@example.test',
            'password' => 'password123',
            'mfa_secret' => $secret,
            'mfa_enabled' => true,
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'mfa@example.test',
            'password' => 'password123',
            'mfa_code' => '000000',
        ]);

        $response->assertUnauthorized()
            ->assertJsonPath('message', 'Code d\'authentification invalide.');

        // Vérifier que le compteur d'échecs est incrémenté
        $user->refresh();
        $this->assertEquals(1, $user->failed_login_attempts);
    }

    /**
     * Test de la désactivation MFA (patients uniquement)
     */
    public function test_patient_can_disable_mfa_with_valid_code(): void
    {
        $secret = $this->totpService->generateSecret();
        $patient = User::factory()->patient()->create([
            'mfa_secret' => $secret,
            'mfa_enabled' => true,
        ]);

        $validCode = $this->totpService->getCurrentCode($secret);

        $response = $this->actingAs($patient, 'sanctum')
            ->postJson('/api/mfa/disable', [
                'code' => $validCode,
            ]);

        $response->assertOk()
            ->assertJsonPath('message', 'MFA désactivé avec succès.')
            ->assertJsonPath('mfa_enabled', false);

        // Vérifier que MFA est désactivé
        $patient->refresh();
        $this->assertFalse($patient->mfa_enabled);
        $this->assertNull($patient->mfa_secret);
    }

    /**
     * Test que le personnel ne peut pas désactiver MFA
     */
    public function test_staff_cannot_disable_mfa(): void
    {
        $secret = $this->totpService->generateSecret();
        $doctor = User::factory()->doctor()->create([
            'mfa_secret' => $secret,
            'mfa_enabled' => true,
        ]);

        $validCode = $this->totpService->getCurrentCode($secret);

        $response = $this->actingAs($doctor, 'sanctum')
            ->postJson('/api/mfa/disable', [
                'code' => $validCode,
            ]);

        $response->assertStatus(403)
            ->assertJsonPath('message', 'Le personnel médical ne peut pas désactiver MFA.');

        // Vérifier que MFA est toujours activé
        $doctor->refresh();
        $this->assertTrue($doctor->mfa_enabled);
    }

    /**
     * Test que le personnel sans MFA ne peut pas se connecter
     */
    public function test_staff_without_mfa_cannot_login(): void
    {
        $doctor = User::factory()->doctor()->create([
            'email' => 'doctor@example.test',
            'password' => 'password123',
            'mfa_enabled' => false,
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'doctor@example.test',
            'password' => 'password123',
        ]);

        $response->assertStatus(403)
            ->assertJsonPath('requires_mfa_setup', true)
            ->assertJsonPath('message', 'L\'authentification à deux facteurs doit être activée pour votre compte.');
    }

    /**
     * Test de validation du code MFA (format)
     */
    public function test_mfa_code_must_be_6_digits(): void
    {
        $secret = $this->totpService->generateSecret();
        $user = User::factory()->patient()->create([
            'mfa_secret' => $secret,
            'mfa_enabled' => false,
        ]);

        // Code trop court
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/enable', ['code' => '12345'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);

        // Code trop long
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/enable', ['code' => '1234567'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);

        // Code avec lettres
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/mfa/enable', ['code' => 'ABC123'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);
    }
}
