<?php

namespace App\Http\Resources;

use App\Models\MedicalAccessLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin MedicalAccessLog
 */
class MedicalAccessLogResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'actor_id' => $this->actor_id,
            'patient_id' => $this->patient_id,
            'resource_type' => $this->resource_type,
            'resource_id' => $this->resource_id,
            'action' => $this->action,
            'outcome' => $this->outcome,
            'ip_address' => $this->ip_address,
            'created_at' => $this->created_at->toIso8601ZuluString(),
        ];
    }
}
