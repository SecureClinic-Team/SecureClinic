<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Services\TotpService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

/**
 * Premier accès du personnel : jeton limité « mfa:setup » (docs/MFA-TOTP.md).
 */
class MfaEnrollmentTest extends TestCase
{
    use RefreshDatabase;

    private function loginStaffWithoutMfa(string $email = 'doctor@example.test'): string
    {
        User::factory()->doctor()->create([
            'email' => $email,
            'password' => 'password123',
            'mfa_enabled' => false,
        ]);

        $response = $this->postJson('/api/login', ['email' => $email, 'password' => 'password123']);

        $response->assertStatus(403)->assertJsonPath('requires_mfa_setup', true);

        return $response->json('setup_token');
    }

    public function test_staff_without_mfa_gets_a_limited_short_lived_token(): void
    {
        $setupToken = $this->loginStaffWithoutMfa();

        $this->assertNotEmpty($setupToken);
        $token = PersonalAccessToken::findToken($setupToken);
        $this->assertSame(['mfa:setup'], $token->abilities);
        $this->assertTrue($token->expires_at->isFuture());
        $this->assertTrue($token->expires_at->lessThanOrEqualTo(now()->addMinutes(15)));
    }

    public function test_patient_and_wrong_password_never_get_a_setup_token(): void
    {
        User::factory()->patient()->create(['email' => 'p@example.test', 'password' => 'password123']);
        User::factory()->doctor()->create(['email' => 'd@example.test', 'password' => 'password123']);

        $this->postJson('/api/login', ['email' => 'p@example.test', 'password' => 'password123'])
            ->assertOk()
            ->assertJsonMissingPath('setup_token');

        $this->postJson('/api/login', ['email' => 'd@example.test', 'password' => 'mauvais'])
            ->assertStatus(401)
            ->assertJsonMissingPath('setup_token');
    }

    public function test_limited_token_can_set_up_and_enable_mfa_then_is_revoked(): void
    {
        $setupToken = $this->loginStaffWithoutMfa();
        $totp = new TotpService();

        $secret = $this->withToken($setupToken)->postJson('/api/mfa/setup')
            ->assertOk()
            ->json('secret');

        $this->withToken($setupToken)->postJson('/api/mfa/enable', ['code' => $totp->getCurrentCode($secret)])
            ->assertOk()
            ->assertJsonPath('mfa_enabled', true)
            ->assertJsonPath('relogin_required', true);

        // Le jeton limité est supprimé : il faut se reconnecter.
        $this->assertNull(PersonalAccessToken::findToken($setupToken));
        $this->app['auth']->forgetGuards();
        $this->withToken($setupToken)->getJson('/api/mfa/status')->assertStatus(401);

        // Connexion normale avec le code : jeton complet.
        $this->postJson('/api/login', [
            'email' => 'doctor@example.test',
            'password' => 'password123',
            'mfa_code' => $totp->getCurrentCode($secret),
        ])->assertOk()->assertJsonPath('user.role', 'doctor');
    }

    public function test_limited_token_is_refused_everywhere_else(): void
    {
        $setupToken = $this->loginStaffWithoutMfa();

        foreach (['/api/user', '/api/mfa/status', '/api/agenda', '/api/patients', '/api/records',
            '/api/appointments', '/api/prescriptions', '/api/doctors', '/api/admin/users'] as $url) {
            $this->app['auth']->forgetGuards();
            $this->withToken($setupToken)->getJson($url)->assertStatus(403);
        }

        $this->app['auth']->forgetGuards();
        $this->withToken($setupToken)->postJson('/api/mfa/disable', ['code' => '123456'])->assertStatus(403);
    }

    public function test_limited_token_cannot_enable_mfa_with_a_wrong_code(): void
    {
        $setupToken = $this->loginStaffWithoutMfa();
        $this->withToken($setupToken)->postJson('/api/mfa/setup')->assertOk();

        $this->withToken($setupToken)->postJson('/api/mfa/enable', ['code' => '000000'])->assertStatus(400);
        $this->assertNotNull(PersonalAccessToken::findToken($setupToken));
        $this->assertFalse(User::where('email', 'doctor@example.test')->first()->mfa_enabled);
    }

    public function test_a_new_login_replaces_the_previous_limited_token(): void
    {
        $first = $this->loginStaffWithoutMfa();
        $second = $this->postJson('/api/login', ['email' => 'doctor@example.test', 'password' => 'password123'])
            ->json('setup_token');

        $this->assertNull(PersonalAccessToken::findToken($first));
        $this->assertNotNull(PersonalAccessToken::findToken($second));
        $this->assertSame(1, PersonalAccessToken::where('name', 'mfa-setup')->count());
    }

    public function test_full_token_still_works_on_protected_routes(): void
    {
        User::factory()->patient()->create(['email' => 'p@example.test', 'password' => 'password123']);
        $token = $this->postJson('/api/login', ['email' => 'p@example.test', 'password' => 'password123'])
            ->json('token');

        $this->withToken($token)->getJson('/api/user')->assertOk()->assertJsonPath('role', 'patient');
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/mfa/status')->assertOk();
    }
}
