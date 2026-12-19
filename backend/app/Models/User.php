<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string $password
 * @property string $role
 * @property int $failed_login_attempts
 * @property \Illuminate\Support\Carbon|null $locked_until
 * @property string|null $mfa_secret
 * @property bool $mfa_enabled
 * @property \Illuminate\Support\Carbon|null $email_verified_at
 * @property \Illuminate\Support\Carbon $created_at
 * @property \Illuminate\Support\Carbon $updated_at
 */
class User extends Authenticatable
{
    public const ROLE_PATIENT = 'patient';

    public const ROLE_DOCTOR = 'doctor';

    public const ROLE_SECRETARY = 'secretary';

    public const ROLE_ADMIN = 'admin';

    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Default attribute values.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'role' => self::ROLE_PATIENT,
        'mfa_enabled' => false,
    ];

    /**
     * The attributes that are mass assignable.
     * Role is intentionally excluded to prevent mass-assignment privilege escalation (API3/API5).
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'specialty',
        'phone',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'mfa_secret',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'locked_until' => 'datetime',
            'mfa_enabled' => 'boolean',
            'mfa_required' => 'boolean',
        ];
    }

    public function hasRole(string $role): bool
    {
        return $this->role === $role;
    }

    /**
     * @param  list<string>  $roles
     */
    public function hasAnyRole(array $roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    public function isPatient(): bool
    {
        return $this->hasRole(self::ROLE_PATIENT);
    }

    public function isDoctor(): bool
    {
        return $this->hasRole(self::ROLE_DOCTOR);
    }

    public function isSecretary(): bool
    {
        return $this->hasRole(self::ROLE_SECRETARY);
    }

    public function isAdmin(): bool
    {
        return $this->hasRole(self::ROLE_ADMIN);
    }

    /**
     * @return HasMany<PatientRecord, $this>
     */
    public function patientRecords(): HasMany
    {
        return $this->hasMany(PatientRecord::class);
    }

    /**
     * @return HasMany<Appointment, $this>
     */
    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class, 'patient_id');
    }

    /**
     * @return HasMany<Appointment, $this>
     */
    public function doctorAppointments(): HasMany
    {
        return $this->hasMany(Appointment::class, 'doctor_id');
    }

    /**
     * @return HasMany<Prescription, $this>
     */
    public function prescriptions(): HasMany
    {
        return $this->hasMany(Prescription::class, 'patient_id');
    }

    /**
     * @return HasMany<Prescription, $this>
     */
    public function issuedPrescriptions(): HasMany
    {
        return $this->hasMany(Prescription::class, 'doctor_id');
    }

    /**
     * Vérifier si l'utilisateur fait partie du personnel (doctor, secretary, admin)
     * Le personnel doit avoir MFA activé
     */
    public function isStaff(): bool
    {
        return in_array($this->role, ['doctor', 'secretary', 'admin'], true);
    }

    /**
     * Vérifier si le compte est verrouillé
     */
    public function isLocked(): bool
    {
        return $this->locked_until?->isFuture() ?? false;
    }

    /**
     * Incrémenter le compteur d'échecs de connexion
     * Verrouiller le compte après 5 échecs (15 minutes)
     */
    public function incrementFailedLoginAttempts(): void
    {
        $this->failed_login_attempts++;

        if ($this->failed_login_attempts >= 5) {
            $this->locked_until = now()->addMinutes(15);
        }

        $this->save();
    }

    /**
     * Réinitialiser le compteur d'échecs après une connexion réussie
     */
    public function resetFailedLoginAttempts(): void
    {
        $this->failed_login_attempts = 0;
        $this->locked_until = null;
        $this->save();
    }

    /**
     * Vérifier si le MFA doit être obligatoire pour cet utilisateur
     */
    public function requiresMfa(): bool
    {
        return $this->isStaff();
    }

    /**
     * Determine whether this doctor has an established care relationship with the given patient.
     */
    public function treatsPatient(self $patient): bool
    {
        if (! $this->isDoctor() || ! $patient->isPatient()) {
            return false;
        }

        return $this->doctorAppointments()->where('patient_id', $patient->id)->exists()
            || PatientRecord::query()
                ->where('doctor_id', $this->id)
                ->where('user_id', $patient->id)
                ->exists()
            || $this->issuedPrescriptions()->where('patient_id', $patient->id)->exists();
    }
}
