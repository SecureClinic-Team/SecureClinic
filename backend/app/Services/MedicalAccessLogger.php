<?php

namespace App\Services;

use App\Models\MedicalAccessLog;
use App\Models\User;
use Illuminate\Http\Request;

class MedicalAccessLogger
{
    public function record(
        Request $request,
        ?User $actor,
        ?int $patientId,
        string $resourceType,
        ?int $resourceId,
        string $action,
        string $outcome,
    ): MedicalAccessLog {
        return MedicalAccessLog::query()->create([
            'actor_id' => $actor?->id,
            'patient_id' => $patientId,
            'resource_type' => $resourceType,
            'resource_id' => $resourceId,
            'action' => $action,
            'outcome' => $outcome,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);
    }
}
