<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use RefreshDatabase;

    /**
     * P3 - Vérifier que les mots de passe sont hachés avec Argon2id
     */
    public function test_passwords_are_hashed_with_argon2id(): void
    {
        $user = User::factory()->create([
            'password' => 'test-password-123',
        ]);

        // Vérifier que le mot de passe stocké commence par $argon2id$
        $this->assertStringStartsWith('$argon2id$', $user->password);

        // Vérifier que Hash::check fonctionne correctement
        $this->assertTrue(Hash::check('test-password-123', $user->password));
        $this->assertFalse(Hash::check('wrong-password', $user->password));
    }

    /**
     * P3 - Vérifier que le throttling est actif sur /api/login
     */
    public function test_login_endpoint_has_rate_limiting(): void
    {
        $user = User::factory()->create([
            'email' => 'test@example.test',
            'password' => 'test-password',
        ]);

        // Faire 5 tentatives (limite configurée : throttle:5,1)
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertUnauthorized();
        }

        // La 6ème tentative doit être bloquée (429 Too Many Requests)
        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'test-password',
        ]);

        $response->assertStatus(429);
    }

    /**
     * P3 - Vérifier que les messages d'erreur sont génériques
     * (ne révèlent pas si l'email existe ou non)
     */
    public function test_login_errors_are_generic(): void
    {
        User::factory()->create([
            'email' => 'existing@example.test',
            'password' => 'password123',
        ]);

        // Email existant, mauvais mot de passe
        $response1 = $this->postJson('/api/login', [
            'email' => 'existing@example.test',
            'password' => 'wrong-password',
        ]);

        // Email inexistant
        $response2 = $this->postJson('/api/login', [
            'email' => 'nonexistent@example.test',
            'password' => 'some-password',
        ]);

        // Les deux doivent retourner le même message générique
        $this->assertEquals(
            $response1->json('message'),
            $response2->json('message')
        );

        // Le message doit être générique (ne pas révéler de détails)
        $this->assertStringNotContainsStringIgnoringCase('user', $response1->json('message'));
        $this->assertStringNotContainsStringIgnoringCase('exists', $response1->json('message'));
        $this->assertStringNotContainsStringIgnoringCase('found', $response1->json('message'));
    }

    /**
     * P3 - Vérifier que les tokens sont révocables
     */
    public function test_tokens_can_be_revoked(): void
    {
        $user = User::factory()->create();
        
        // Créer un vrai token Sanctum
        $tokenResult = $user->createToken('test-token');
        $token = $tokenResult->plainTextToken;

        // Le token fonctionne
        $this->withToken($token)
            ->getJson('/api/user')
            ->assertOk();

        // Révoquer tous les tokens
        $user->tokens()->delete();
        
        // Vérifier que les tokens ont été supprimés de la DB
        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_id' => $user->id,
        ]);
    }

    /**
     * P3 - Vérifier qu'un utilisateur non authentifié ne peut pas accéder aux endpoints protégés
     */
    public function test_protected_endpoints_require_authentication(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
        $this->getJson('/api/records')->assertUnauthorized();
        $this->postJson('/api/records')->assertUnauthorized();
    }

    /**
     * P3 - Vérifier que les mots de passe ne sont jamais exposés dans les réponses JSON
     */
    public function test_passwords_are_never_exposed_in_json_responses(): void
    {
        $user = User::factory()->create([
            'email' => 'test@example.test',
            'password' => 'secret-password',
        ]);

        // Login
        $loginResponse = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'secret-password',
        ]);

        $loginResponse->assertOk()
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('password');

        // Profile
        $this->actingAs($user, 'sanctum')
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonMissingPath('password');
    }

    /**
     * P3 - Vérifier la validation stricte des entrées
     */
    public function test_login_validates_input_strictly(): void
    {
        // Email invalide
        $this->postJson('/api/login', [
            'email' => 'not-an-email',
            'password' => 'password123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        // Email manquant
        $this->postJson('/api/login', [
            'password' => 'password123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        // Mot de passe manquant
        $this->postJson('/api/login', [
            'email' => 'test@example.test',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        // Mot de passe trop long (max 128)
        $this->postJson('/api/login', [
            'email' => 'test@example.test',
            'password' => str_repeat('a', 129),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    /**
     * P3 - Vérifier que logout révoque le token courant
     */
    public function test_logout_revokes_current_token(): void
    {
        $user = User::factory()->create();

        // Se connecter et obtenir un token
        $token = $user->createToken('test-token')->plainTextToken;
        $tokenId = $user->tokens()->first()->id;

        // Vérifier que le token fonctionne
        $this->withToken($token)
            ->getJson('/api/user')
            ->assertOk();

        // Se déconnecter
        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Déconnexion réussie.');

        // Vérifier que le token a été supprimé de la DB
        $this->assertDatabaseMissing('personal_access_tokens', [
            'id' => $tokenId,
        ]);
    }

    /**
     * P3 - Vérifier que logout nécessite l'authentification
     */
    public function test_logout_requires_authentication(): void
    {
        $this->postJson('/api/logout')
            ->assertUnauthorized();
    }
}
