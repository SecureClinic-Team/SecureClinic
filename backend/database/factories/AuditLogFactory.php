<?php

namespace Database\Factories;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\AuditLog>
 */
class AuditLogFactory extends Factory
{
    protected $model = AuditLog::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'event_type' => fake()->randomElement([
                AuditLog::EVENT_LOGIN_SUCCESS,
                AuditLog::EVENT_LOGIN_FAILED,
                AuditLog::EVENT_REGISTER,
                AuditLog::EVENT_MFA_ENABLED,
                AuditLog::EVENT_USER_UPDATED,
            ]),
            'description' => fake()->sentence(),
            'ip_address' => fake()->ipv4(),
            'user_agent' => fake()->userAgent(),
            'url' => fake()->url(),
            'http_method' => fake()->randomElement(['GET', 'POST', 'PATCH', 'DELETE']),
            'severity' => fake()->randomElement(['info', 'warning', 'critical']),
            'status' => fake()->randomElement(['success', 'failed']),
            'created_at' => fake()->dateTimeBetween('-30 days', 'now'),
        ];
    }

    /**
     * Indicate that the event is critical.
     */
    public function critical(): static
    {
        return $this->state(fn (array $attributes) => [
            'severity' => 'critical',
        ]);
    }

    /**
     * Indicate that the event failed.
     */
    public function failed(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'failed',
        ]);
    }
}
