<?php

namespace App\Http\Resources;

use App\Models\Prescription;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Prescription
 */
class PrescriptionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'patient_id' => $this->patient_id,
            'doctor_id' => $this->doctor_id,
            'doctor' => $this->doctor->name,
            'issued_at' => $this->issued_at->toIso8601ZuluString(),
            'medication' => $this->medication,
            'instructions' => $this->instructions,
            'pdf_size' => $this->pdf_size,
            'pdf_sha256' => $this->pdf_sha256,
        ];
    }
}
