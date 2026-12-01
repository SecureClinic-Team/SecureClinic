<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PatientRecordTest extends TestCase
{
    use RefreshDatabase;

    public function test_records_require_authentication(): void
    {
        $this->getJson('/api/records')->assertUnauthorized();
    }

    public function test_a_user_can_create_and_read_their_own_records(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $createResponse = $this->postJson('/api/records', [
            'title' => 'Consultation de démonstration',
            'details' => 'Données fictives uniquement.',
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.title', 'Consultation de démonstration');

        $recordId = $createResponse->json('data.id');

        $this->getJson('/api/records')
            ->assertOk()
            ->assertJsonPath('data.0.id', $recordId);

        $this->getJson("/api/records/{$recordId}")
            ->assertOk()
            ->assertJsonPath('data.id', $recordId);
    }

    public function test_a_user_cannot_read_another_users_record(): void
    {
        $owner = User::factory()->create();
        $record = $owner->patientRecords()->create([
            'title' => 'Dossier privé',
            'details' => 'Données fictives.',
        ]);

        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/records/{$record->id}")->assertNotFound();
        $this->getJson('/api/records')->assertJsonCount(0, 'data');
    }

    public function test_record_input_is_validated(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/records', [
            'title' => str_repeat('a', 151),
            'details' => ['invalid'],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'details']);
    }
}
