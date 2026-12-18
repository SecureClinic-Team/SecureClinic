<?php

namespace App\Policies;

use App\Models\Prescription;
use App\Models\User;

class PrescriptionPolicy
{
    public function view(User $user, Prescription $prescription): bool
    {
        if ($prescription->patient_id === $user->id) {
            return true;
        }

        return $user->isDoctor() && $prescription->doctor_id === $user->id;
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
