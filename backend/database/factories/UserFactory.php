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
            'role' => User::ROLE_PATIENT,
            'specialty' => null,
            'phone' => '06 00 00 00 00',
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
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

    public function patient(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_PATIENT,
            'specialty' => null,
        ]);
    }

    public function doctor(string $specialty = 'Médecine générale'): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_DOCTOR,
            'specialty' => $specialty,
        ]);
    }

    public function secretary(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_SECRETARY,
            'specialty' => null,
        ]);
    }

    public function admin(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_ADMIN,
            'specialty' => null,
        ]);
    }
}
