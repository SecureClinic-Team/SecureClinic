<?php

namespace App\Policies;

use App\Models\PatientRecord;
use App\Models\User;

class PatientRecordPolicy
{
    public function viewOwn(User $user, PatientRecord $record): bool
    {
        return $record->user_id === $user->id;
    }

    public function viewForPatient(User $user, User $patient): bool
    {
        return $user->treatsPatient($patient);
    }

    public function createForPatient(User $user, User $patient): bool
    {
        return $user->treatsPatient($patient);
    }
}
