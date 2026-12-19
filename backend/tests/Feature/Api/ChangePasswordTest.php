<?php

namespace Tests\Feature\Api;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpClientRequest;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class ChangePasswordTest extends TestCase
{
    use RefreshDatabase;

    private const INITIAL_PASSWORD = 'OldSecureP@ss2026!Abc';

    private const NEW_PASSWORD = 'NewSecureP@ss2026!Xyz';

    /** @var list<string> */
    private array $compromisedPasswords = [];

    protected function setUp(): void
    {
        parent::setUp();

        $this->compromisedPasswords = [];

        // Évite toute dépendance réseau à HaveIBeenPwned dans les tests.
        Http::fake([
            'https://api.pwnedpasswords.com/range/*' => function (HttpClientRequest $request) {
                $prefix = strtoupper(basename($request->url()));
                $lines = [];

                foreach ($this->compromisedPasswords as $password) {
                    $sha1 = strtoupper(sha1($password));
                    if (str_starts_with($sha1, $prefix)) {
                        $lines[] = substr($sha1, 5).':150';
                    }
                }

                return Http::response(implode("\r\n", $lines), 200);
            },
        ]);
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $this->postJson('/api/user/change-password', [
            'current_password' => self::INITIAL_PASSWORD,
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
        ])->assertUnauthorized();
    }

    public function test_limited_mfa_setup_token_is_rejected(): void
    {
        User::factory()->doctor()->create([
            'email' => 'doctor-nomfa@example.test',
            'password' => self::INITIAL_PASSWORD,
            'mfa_enabled' => false,
        ]);

        $setupToken = $this->postJson('/api/login', [
            'email' => 'doctor-nomfa@example.test',
            'password' => self::INITIAL_PASSWORD,
        ])->assertForbidden()
            ->assertJsonPath('requires_mfa_setup', true)
            ->json('setup_token');

        $this->app['auth']->forgetGuards();

        $this->withToken($setupToken)
            ->postJson('/api/user/change-password', [
                'current_password' => self::INITIAL_PASSWORD,
                'password' => self::NEW_PASSWORD,
                'password_confirmation' => self::NEW_PASSWORD,
            ])->assertForbidden();
    }

    public function test_wrong_current_password_returns_422_with_generic_message_first(): void
    {
        $user = User::factory()->patient()->create([
            'password' => self::INITIAL_PASSWORD,
        ]);
        $token = $user->createToken('api')->plainTextToken;

        // Même avec un nouveau mot de passe faible, l'ancien mot de passe est vérifié en premier.
        $response = $this->withToken($token)
            ->postJson('/api/user/change-password', [
                'current_password' => 'WrongPassword123!',
                'password' => 'short',
                'password_confirmation' => 'short',
            ]);

        $response->assertUnprocessable()
            ->assertExactJson([
                'message' => 'Les informations fournies sont invalides.',
            ]);

        $user->refresh();
        $this->assertTrue(Hash::check(self::INITIAL_PASSWORD, $user->password));
        $this->assertDatabaseMissing('audit_logs', [
            'user_id' => $user->id,
            'event_type' => AuditLog::EVENT_PASSWORD_CHANGED,
        ]);
    }

    public function test_new_password_cannot_match_current_password(): void
    {
        $user = User::factory()->patient()->create([
            'password' => self::INITIAL_PASSWORD,
        ]);
        $token = $user->createToken('api')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/user/change-password', [
                'current_password' => self::INITIAL_PASSWORD,
                'password' => self::INITIAL_PASSWORD,
                'password_confirmation' => self::INITIAL_PASSWORD,
            ])->assertUnprocessable()
            ->assertJsonStructure(['message']);

        $this->assertDatabaseMissing('audit_logs', [
            'user_id' => $user->id,
            'event_type' => AuditLog::EVENT_PASSWORD_CHANGED,
        ]);
    }

    public function test_password_policy_matches_registration_rules(): void
    {
        $invalidPasswords = [
            'Short1!a',            // < 12 caractères
            'nouppercase123!@#',   // sans majuscule
            'NOLOWERCASE123!@#',   // sans minuscule
            'NoNumbersHere!@#',    // sans chiffre
            'NoSymbolsHere1234',   // sans symbole
        ];

        foreach ($invalidPasswords as $index => $candidate) {
            $user = User::factory()->patient()->create([
                'email' => "policy{$index}@example.test",
                'password' => self::INITIAL_PASSWORD,
            ]);
            $token = $user->createToken('api')->plainTextToken;
            $this->app['auth']->forgetGuards();

            $this->withToken($token)
                ->postJson('/api/user/change-password', [
                    'current_password' => self::INITIAL_PASSWORD,
                    'password' => $candidate,
                    'password_confirmation' => $candidate,
                ])->assertUnprocessable()
                ->assertJsonValidationErrors(['password']);
        }

        // Confirmation différente
        $user = User::factory()->patient()->create([
            'password' => self::INITIAL_PASSWORD,
        ]);
        $token = $user->createToken('api')->plainTextToken;
        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->postJson('/api/user/change-password', [
                'current_password' => self::INITIAL_PASSWORD,
                'password' => self::NEW_PASSWORD,
                'password_confirmation' => 'MismatchP@ss2026!Zyx',
            ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    public function test_compromised_password_is_rejected(): void
    {
        $compromisedCandidate = 'CompromisedP@ss2026!';
        $this->compromisedPasswords[] = $compromisedCandidate;

        $user = User::factory()->patient()->create([
            'password' => self::INITIAL_PASSWORD,
        ]);
        $token = $user->createToken('api')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/user/change-password', [
                'current_password' => self::INITIAL_PASSWORD,
                'password' => $compromisedCandidate,
                'password_confirmation' => $compromisedCandidate,
            ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        $user->refresh();
        $this->assertTrue(Hash::check(self::INITIAL_PASSWORD, $user->password));
    }

    public function test_all_authenticated_roles_can_change_password_and_response_is_only_message(): void
    {
        $users = [
            User::factory()->patient()->create(['password' => self::INITIAL_PASSWORD]),
            User::factory()->doctor()->withMfa()->create(['password' => self::INITIAL_PASSWORD]),
            User::factory()->secretary()->withMfa()->create(['password' => self::INITIAL_PASSWORD]),
            User::factory()->admin()->withMfa()->create(['password' => self::INITIAL_PASSWORD]),
        ];

        foreach ($users as $user) {
            $token = $user->createToken('api')->plainTextToken;
            $this->app['auth']->forgetGuards();

            $response = $this->withToken($token)
                ->postJson('/api/user/change-password', [
                    'current_password' => self::INITIAL_PASSWORD,
                    'password' => self::NEW_PASSWORD,
                    'password_confirmation' => self::NEW_PASSWORD,
                ]);

            $response->assertOk();
            $this->assertSame(['message'], array_keys($response->json()));

            $user->refresh();
            $this->assertStringStartsWith('$argon2id$', $user->password);
            $this->assertTrue(Hash::check(self::NEW_PASSWORD, $user->password));
            $this->assertFalse(Hash::check(self::INITIAL_PASSWORD, $user->password));
        }
    }

    public function test_other_tokens_are_revoked_while_current_token_remains_active(): void
    {
        $user = User::factory()->patient()->create([
            'password' => self::INITIAL_PASSWORD,
        ]);

        $currentToken = $user->createToken('current-browser')->plainTextToken;
        $otherPhoneToken = $user->createToken('other-phone')->plainTextToken;
        $otherLaptopToken = $user->createToken('other-laptop')->plainTextToken;

        $this->withToken($currentToken)
            ->postJson('/api/user/change-password', [
                'current_password' => self::INITIAL_PASSWORD,
                'password' => self::NEW_PASSWORD,
                'password_confirmation' => self::NEW_PASSWORD,
            ])->assertOk();

        $this->assertNotNull(PersonalAccessToken::findToken($currentToken));
        $this->assertNull(PersonalAccessToken::findToken($otherPhoneToken));
        $this->assertNull(PersonalAccessToken::findToken($otherLaptopToken));

        $this->app['auth']->forgetGuards();
        $this->withToken($currentToken)->getJson('/api/user')->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($otherPhoneToken)->getJson('/api/user')->assertUnauthorized();

        $this->app['auth']->forgetGuards();
        $this->withToken($otherLaptopToken)->getJson('/api/user')->assertUnauthorized();
    }

    public function test_transient_session_revokes_existing_api_tokens_on_password_change(): void
    {
        $user = User::factory()->patient()->create([
            'password' => self::INITIAL_PASSWORD,
        ]);
        $existingToken = $user->createToken('mobile-device')->plainTextToken;

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/user/change-password', [
                'current_password' => self::INITIAL_PASSWORD,
                'password' => self::NEW_PASSWORD,
                'password_confirmation' => self::NEW_PASSWORD,
            ])->assertOk();

        $this->assertNull(PersonalAccessToken::findToken($existingToken));
    }

    public function test_password_change_writes_audit_event_without_any_password(): void
    {
        $user = User::factory()->patient()->create([
            'password' => self::INITIAL_PASSWORD,
        ]);
        $token = $user->createToken('api')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/user/change-password', [
                'current_password' => self::INITIAL_PASSWORD,
                'password' => self::NEW_PASSWORD,
                'password_confirmation' => self::NEW_PASSWORD,
            ])->assertOk();

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'event_type' => AuditLog::EVENT_PASSWORD_CHANGED,
            'severity' => 'warning',
            'status' => 'success',
        ]);

        $log = AuditLog::query()
            ->where('user_id', $user->id)
            ->where('event_type', AuditLog::EVENT_PASSWORD_CHANGED)
            ->firstOrFail();

        $this->assertNull($log->old_values);
        $this->assertNull($log->new_values);

        $serializedLog = (string) json_encode($log->toArray());
        $this->assertStringNotContainsString(self::INITIAL_PASSWORD, $serializedLog);
        $this->assertStringNotContainsString(self::NEW_PASSWORD, $serializedLog);
    }

    public function test_change_password_is_rate_limited_to_5_requests_per_minute(): void
    {
        $user = User::factory()->patient()->create([
            'password' => self::INITIAL_PASSWORD,
        ]);
        $token = $user->createToken('api')->plainTextToken;

        for ($i = 1; $i <= 5; $i++) {
            $this->withToken($token)
                ->postJson('/api/user/change-password', [
                    'current_password' => 'WrongPassword123!',
                    'password' => self::NEW_PASSWORD,
                    'password_confirmation' => self::NEW_PASSWORD,
                ])->assertUnprocessable();
        }

        $this->withToken($token)
            ->postJson('/api/user/change-password', [
                'current_password' => 'WrongPassword123!',
                'password' => self::NEW_PASSWORD,
                'password_confirmation' => self::NEW_PASSWORD,
            ])->assertTooManyRequests();
    }
}
