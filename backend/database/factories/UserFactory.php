<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
            'role' => 'patient', // Par défaut, les utilisateurs sont des patients
            'failed_login_attempts' => 0,
            'locked_until' => null,
            'mfa_secret' => null,
            'mfa_enabled' => false,
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    /**
     * Créer un utilisateur avec un rôle spécifique
     */
    public function withRole(string $role): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => $role,
        ]);
    }

    /**
     * Créer un patient
     */
    public function patient(): static
    {
        return $this->withRole('patient');
    }

    /**
     * Créer un médecin (MFA désactivé par défaut pour les tests)
     */
    public function doctor(): static
    {
        return $this->withRole('doctor');
    }

    /**
     * Créer une secrétaire (MFA désactivé par défaut pour les tests)
     */
    public function secretary(): static
    {
        return $this->withRole('secretary');
    }

    /**
     * Créer un administrateur (MFA désactivé par défaut pour les tests)
     */
    public function admin(): static
    {
        return $this->withRole('admin');
    }

    /**
     * Créer un utilisateur avec MFA activé
     */
    public function withMfa(): static
    {
        return $this->state(fn (array $attributes) => [
            'mfa_secret' => base64_encode(random_bytes(32)),
            'mfa_enabled' => true,
        ]);
    }

    /**
     * Créer un utilisateur verrouillé
     */
    public function locked(): static
    {
        return $this->state(fn (array $attributes) => [
            'failed_login_attempts' => 5,
            'locked_until' => now()->addMinutes(15),
        ]);
    }
}
