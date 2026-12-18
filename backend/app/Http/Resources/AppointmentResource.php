<?php

namespace App\Http\Resources;

use App\Models\Appointment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Appointment
 */
class AppointmentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'doctor_id' => $this->doctor_id,
            'doctor' => $this->doctor->name,
            'specialty' => $this->doctor->specialty ?? 'Médecine générale',
            'starts_at' => $this->starts_at->toIso8601ZuluString(),
            'status' => $this->status,
        ];
    }
}
