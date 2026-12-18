<?php

namespace App\Http\Resources;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Administrative patient summary only — never exposes medical records or prescriptions (API3).
 *
 * @mixin User
 */
class PatientSummaryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var string|null $lastVisitRaw */
        $lastVisitRaw = $this->getAttribute('last_visit');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'last_visit' => is_string($lastVisitRaw) && $lastVisitRaw !== ''
                ? CarbonImmutable::parse($lastVisitRaw, 'UTC')->toIso8601ZuluString()
                : null,
        ];
    }
}
