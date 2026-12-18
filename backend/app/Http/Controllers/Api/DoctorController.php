<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\DoctorResource;
use App\Models\User;
use App\Services\AppointmentSlotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class DoctorController extends Controller
{
    public function __construct(
        private readonly AppointmentSlotService $slots,
    ) {}

    public function index(): AnonymousResourceCollection
    {
        $doctors = User::query()
            ->where('role', User::ROLE_DOCTOR)
            ->orderBy('name')
            ->get(['id', 'name', 'specialty']);

        return DoctorResource::collection($doctors);
    }

    public function slots(int $doctor): JsonResponse
    {
        $doctorUser = User::query()
            ->where('role', User::ROLE_DOCTOR)
            ->findOrFail($doctor, ['id', 'role']);

        return response()->json([
            'data' => $this->slots->availableSlots($doctorUser),
        ]);
    }
}
