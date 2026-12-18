<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property Carbon $starts_at
 * @property Carbon|null $cancelled_at
 */
class Appointment extends Model
{
    public const STATUS_PLANNED = 'planned';

    public const STATUS_CANCELLED = 'cancelled';

    public const MIN_CANCELLATION_HOURS = 24;

    public const MAX_ACTIVE_PER_PATIENT = 5;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => self::STATUS_PLANNED,
    ];

    /**
     * Only client-selectable booking fields are fillable.
     * patient_id, status, cancelled_at and cancelled_by are controlled strictly by the server.
     *
     * @var list<string>
     */
    protected $fillable = [
        'doctor_id',
        'starts_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function cancelledBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function canBeCancelledByPatient(?CarbonInterface $now = null): bool
    {
        if ($this->status !== self::STATUS_PLANNED) {
            return false;
        }

        $reference = ($now ?? now())->copy()->addHours(self::MIN_CANCELLATION_HOURS);

        return $this->starts_at->greaterThanOrEqualTo($reference);
    }
}
