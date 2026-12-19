<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_user_can_log_in_and_receive_a_sanctum_token(): void
    {
        $user = User::factory()->patient()->create([
            'email' => 'bachir@example.test',
            'password' => 'local-test-password',
        ]);

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'local-test-password',
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('user.role', 'patient')
            ->assertJsonMissingPath('user.password')
            ->assertJsonStructure(['token']);

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $user->id,
            'name' => 'api',
        ]);
    }

    public function test_invalid_credentials_are_rejected(): void
    {
        User::factory()->patient()->create([
            'email' => 'bachir@example.test',
            'password' => 'local-test-password',
        ]);

        $this->postJson('/api/login', [
            'email' => 'bachir@example.test',
            'password' => 'wrong-password',
        ])->assertUnauthorized();
    }

    public function test_an_authenticated_user_can_read_their_profile(): void
    {
        $user = User::factory()->patient()->create();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonPath('email', $user->email)
            ->assertJsonPath('role', 'patient');
    }

    public function test_login_requires_valid_credentials(): void
    {
        $this->postJson('/api/login', [
            'email' => 'not-an-email',
            'password' => '',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);
    }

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

    public function test_patient_can_login_without_mfa(): void
    {
        $patient = User::factory()->patient()->create([
            'email' => 'patient@example.test',
            'password' => 'password123',
            'mfa_enabled' => false,
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'patient@example.test',
            'password' => 'password123',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.role', 'patient')
            ->assertJsonPath('user.mfa_enabled', false);
    }
}
