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
            $accounts = [
                ['name' => 'Patient Test', 'email' => 'patient@example.test', 'role' => User::ROLE_PATIENT, 'specialty' => null],
                ['name' => 'Dr. Médecin', 'email' => 'doctor@example.test', 'role' => User::ROLE_DOCTOR, 'specialty' => 'Médecine générale'],
                ['name' => 'Secrétaire Test', 'email' => 'secretary@example.test', 'role' => User::ROLE_SECRETARY, 'specialty' => null],
                ['name' => 'Admin Test', 'email' => 'admin@example.test', 'role' => User::ROLE_ADMIN, 'specialty' => null],
            ];

            foreach ($accounts as $account) {
                $user = User::query()->firstOrCreate(
                    ['email' => $account['email']],
                    [
                        'name' => $account['name'],
                        'password' => 'password', // Compte de démonstration local uniquement.
                        'phone' => '06 00 00 00 00',
                    ],
                );

                $user->forceFill([
                    'name' => $account['name'],
                    'role' => $account['role'],
                    'specialty' => $account['specialty'],
                    'mfa_enabled' => false,
                ])->save();
            }
        }
    }
}
