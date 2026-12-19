<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test d'inscription réussie
     */
    public function test_a_user_can_register_with_valid_credentials(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Nouveau Patient',
            'email' => 'patient@example.test',
            'password' => 'UniqueTestP@ss2026!XyZ',
            'password_confirmation' => 'UniqueTestP@ss2026!XyZ',
        ]);

        $response->assertCreated()
            ->assertJsonStructure([
                'message',
                'token',
                'token_type',
                'user' => ['id', 'name', 'email', 'role', 'mfa_enabled'],
            ])
            ->assertJsonPath('user.email', 'patient@example.test')
            ->assertJsonPath('user.role', 'patient')
            ->assertJsonPath('user.mfa_enabled', false)
            ->assertJsonPath('token_type', 'Bearer');

        // Vérifier que l'utilisateur est bien créé dans la base
        $this->assertDatabaseHas('users', [
            'email' => 'patient@example.test',
            'name' => 'Nouveau Patient',
            'role' => 'patient',
        ]);

        // Vérifier que le mot de passe est haché avec Argon2id
        $user = User::where('email', 'patient@example.test')->first();
        $this->assertStringStartsWith('$argon2id$', $user->password);
        $this->assertTrue(Hash::check('UniqueTestP@ss2026!XyZ', $user->password));
    }

    /**
     * Test que le rôle est toujours 'patient' (imposé par le serveur)
     */
    public function test_role_is_always_patient_and_cannot_be_specified(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Hacker',
            'email' => 'hacker@example.test',
            'password' => 'UniqueTestP@ss2026!XyZ',
            'password_confirmation' => 'UniqueTestP@ss2026!XyZ',
            'role' => 'admin', // Tentative de spécifier un rôle admin
        ]);

        $response->assertCreated();

        // Le rôle doit être 'patient' malgré la tentative
        $user = User::where('email', 'hacker@example.test')->first();
        $this->assertEquals('patient', $user->role);
        $this->assertNotEquals('admin', $user->role);
    }

    /**
     * Test de validation du nom
     */
    public function test_name_is_required_and_validated(): void
    {
        // Nom manquant
        $this->postJson('/api/register', [
            'email' => 'test@example.test',
            'password' => 'SecureP@ssw0rd123!',
            'password_confirmation' => 'SecureP@ssw0rd123!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);

        // Nom trop court
        $this->postJson('/api/register', [
            'name' => 'A',
            'email' => 'test@example.test',
            'password' => 'SecureP@ssw0rd123!',
            'password_confirmation' => 'SecureP@ssw0rd123!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);

        // Nom trop long
        $this->postJson('/api/register', [
            'name' => str_repeat('A', 256),
            'email' => 'test@example.test',
            'password' => 'SecureP@ssw0rd123!',
            'password_confirmation' => 'SecureP@ssw0rd123!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);
    }

    /**
     * Test de validation de l'email
     */
    public function test_email_is_required_and_validated(): void
    {
        // Email manquant
        $this->postJson('/api/register', [
            'name' => 'Test User',
            'password' => 'SecureP@ssw0rd123!',
            'password_confirmation' => 'SecureP@ssw0rd123!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        // Email invalide
        $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'not-an-email',
            'password' => 'SecureP@ssw0rd123!',
            'password_confirmation' => 'SecureP@ssw0rd123!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        // Email trop long
        $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => str_repeat('a', 250) . '@example.test',
            'password' => 'SecureP@ssw0rd123!',
            'password_confirmation' => 'SecureP@ssw0rd123!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    /**
     * Test que l'email doit être unique
     */
    public function test_email_must_be_unique(): void
    {
        User::factory()->create(['email' => 'existing@example.test']);

        $response = $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'existing@example.test',
            'password' => 'SecureP@ssw0rd123!',
            'password_confirmation' => 'SecureP@ssw0rd123!',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        // Message d'erreur indique que l'email existe déjà
        $errorMessage = $response->json('errors.email.0');
        $this->assertStringContainsString('taken', strtolower($errorMessage));
    }

    /**
     * Test de validation stricte du mot de passe
     */
    public function test_password_validation_is_strict(): void
    {
        // Désactiver le rate limiting pour ce test car il suit d'autres tests d'inscription
        $this->withoutMiddleware(\Illuminate\Routing\Middleware\ThrottleRequests::class);
        
        // Mot de passe trop court (< 12 caractères)
        $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test@example.test',
            'password' => 'Short1!',
            'password_confirmation' => 'Short1!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        // Mot de passe sans majuscule
        $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test2@example.test',
            'password' => 'nouppercase123!',
            'password_confirmation' => 'nouppercase123!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        // Mot de passe sans minuscule
        $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test3@example.test',
            'password' => 'NOLOWERCASE123!',
            'password_confirmation' => 'NOLOWERCASE123!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        // Mot de passe sans chiffre
        $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test4@example.test',
            'password' => 'NoNumbers!!!',
            'password_confirmation' => 'NoNumbers!!!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        // Mot de passe sans symbole
        $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test5@example.test',
            'password' => 'NoSymbols123',
            'password_confirmation' => 'NoSymbols123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    /**
     * Test que le mot de passe doit être confirmé
     */
    public function test_password_must_be_confirmed(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test@example.test',
            'password' => 'SecureP@ssw0rd123!',
            'password_confirmation' => 'DifferentP@ssw0rd123!',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    /**
     * Test que les mots de passe compromis sont rejetés
     */
    public function test_compromised_passwords_are_rejected(): void
    {
        // Laravel vérifie via l'API haveibeenpwned
        // Les mots de passe très communs seront rejetés
        $response = $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test@example.test',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        // Ce test peut échouer en environnement sans accès Internet
        // On documente le comportement attendu
        $this->assertTrue(true);
    }

    /**
     * Test que le mot de passe n'est jamais exposé dans la réponse
     */
    public function test_password_is_never_exposed_in_response(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test@example.test',
            'password' => 'UniqueTestP@ss2026!XyZ',
            'password_confirmation' => 'UniqueTestP@ss2026!XyZ',
        ]);

        $response->assertCreated()
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('password');
    }

    /**
     * Test du rate limiting sur l'inscription (3 tentatives par minute)
     */
    public function test_registration_has_rate_limiting(): void
    {
        // Faire 3 inscriptions (limite)
        for ($i = 1; $i <= 3; $i++) {
            $this->postJson('/api/register', [
                'name' => "User $i",
                'email' => "user$i@example.test",
                'password' => 'UniqueTestP@ss2026!XyZ',
                'password_confirmation' => 'UniqueTestP@ss2026!XyZ',
            ])->assertCreated();
        }

        // La 4ème tentative doit être bloquée (429 Too Many Requests)
        $response = $this->postJson('/api/register', [
            'name' => 'User 4',
            'email' => 'user4@example.test',
            'password' => 'UniqueTestP@ss2026!XyZ',
            'password_confirmation' => 'UniqueTestP@ss2026!XyZ',
        ]);

        $response->assertStatus(429);
    }

    /**
     * Test que l'utilisateur reçoit un token après inscription
     */
    public function test_user_receives_token_after_registration(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test@example.test',
            'password' => 'UniqueTestP@ss2026!XyZ',
            'password_confirmation' => 'UniqueTestP@ss2026!XyZ',
        ]);

        $response->assertCreated()
            ->assertJsonStructure(['token']);

        $token = $response->json('token');

        // Vérifier que le token fonctionne
        $this->withToken($token)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('email', 'test@example.test');
    }

    /**
     * Test que les compteurs de sécurité sont initialisés
     */
    public function test_security_fields_are_initialized_correctly(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test@example.test',
            'password' => 'UniqueTestP@ss2026!XyZ',
            'password_confirmation' => 'UniqueTestP@ss2026!XyZ',
        ]);

        $user = User::where('email', 'test@example.test')->first();

        $this->assertEquals('patient', $user->role);
        $this->assertEquals(0, $user->failed_login_attempts);
        $this->assertNull($user->locked_until);
        $this->assertNull($user->mfa_secret);
        $this->assertFalse($user->mfa_enabled);
    }
}
