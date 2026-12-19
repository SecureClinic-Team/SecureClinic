<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Append-only audit trail for medical record and prescription accesses.
 * Never store medical content (titles, details, medications, PDF bytes) here.
 */
class MedicalAccessLog extends Model
{
    public const UPDATED_AT = null;

    public const OUTCOME_ALLOWED = 'allowed';

    public const OUTCOME_DENIED = 'denied';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'actor_id',
        'patient_id',
        'resource_type',
        'resource_id',
        'action',
        'outcome',
        'ip_address',
        'created_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::updating(static fn (): bool => false);
        static::deleting(static fn (): bool => false);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }
}
