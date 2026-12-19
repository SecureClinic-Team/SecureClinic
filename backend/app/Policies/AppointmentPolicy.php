<?php

namespace App\Policies;

use App\Models\Appointment;
use App\Models\User;

class AppointmentPolicy
{
    public function cancelAsPatient(User $user, Appointment $appointment): bool
    {
        return $user->isPatient() && $appointment->patient_id === $user->id;
    }

    public function cancelAsStaff(User $user, Appointment $appointment): bool
    {
        return $user->isSecretary();
    }
}
