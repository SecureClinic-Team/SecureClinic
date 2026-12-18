<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property Carbon $issued_at
 */
class Prescription extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'doctor_id',
        'issued_at',
        'medication',
        'instructions',
        'pdf_path',
        'pdf_sha256',
        'pdf_size',
    ];

    /**
     * Never expose internal storage paths in API responses (API3).
     *
     * @var list<string>
     */
    protected $hidden = [
        'pdf_path',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'issued_at' => 'datetime',
            'medication' => 'encrypted',
            'instructions' => 'encrypted',
            'pdf_size' => 'integer',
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
}
