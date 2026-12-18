<?php

namespace App\Http\Resources;

use App\Models\PatientRecord;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin PatientRecord
 */
class PatientRecordResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'details' => $this->details,
            'doctor_id' => $this->doctor_id,
            'doctor' => $this->doctor?->name,
            'created_at' => $this->created_at?->toIso8601ZuluString(),
        ];
    }
}
