<?php

namespace App\Enums;

enum UserRole: string
{
    case PATIENT = 'patient';
    case DOCTOR = 'doctor';
    case SECRETARY = 'secretary';
    case ADMIN = 'admin';

    /**
     * Get all role values as an array
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /**
     * Get all staff roles (doctor, secretary, admin) as values
     */
    public static function staffRoles(): array
    {
        return array_map(fn($role) => $role->value, [self::DOCTOR, self::SECRETARY, self::ADMIN]);
    }

    /**
     * Check if this role is a staff role (doctor, secretary, or admin)
     */
    public function isStaff(): bool
    {
        return in_array($this, [self::DOCTOR, self::SECRETARY, self::ADMIN]);
    }

    /**
     * Check if this role requires MFA
     */
    public function requiresMfa(): bool
    {
        return $this->isStaff();
    }

    /**
     * Get human-readable label
     */
    public function label(): string
    {
        return match($this) {
            self::PATIENT => 'Patient',
            self::DOCTOR => 'Médecin',
            self::SECRETARY => 'Secrétaire',
            self::ADMIN => 'Administrateur',
        };
    }
}
