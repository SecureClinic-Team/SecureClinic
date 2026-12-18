<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Créer des utilisateurs de test pour chaque rôle (environnement local uniquement)
        if (app()->environment('local')) {
            // Patient
            User::factory()->patient()->create([
                'name' => 'Patient Test',
                'email' => 'patient@example.test',
                'password' => 'password123',
            ]);

            // Médecin (MFA requis mais désactivé pour les tests locaux)
            User::factory()->doctor()->create([
                'name' => 'Dr. Médecin',
                'email' => 'doctor@example.test',
                'password' => 'password123',
            ]);

            // Secrétaire (MFA requis mais désactivé pour les tests locaux)
            User::factory()->secretary()->create([
                'name' => 'Secrétaire Test',
                'email' => 'secretary@example.test',
                'password' => 'password123',
            ]);

            // Administrateur (MFA requis mais désactivé pour les tests locaux)
            User::factory()->admin()->create([
                'name' => 'Admin Test',
                'email' => 'admin@example.test',
                'password' => 'password123',
            ]);
        }
    }
}
