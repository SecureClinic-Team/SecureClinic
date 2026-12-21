<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\PaginatesApiResults;
use App\Http\Controllers\Controller;
use App\Http\Resources\DoctorResource;
use App\Models\User;
use App\Services\AppointmentSlotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use PDO;

class DoctorController extends Controller
{
    use PaginatesApiResults;

    public function __construct(
        private readonly AppointmentSlotService $slots,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = User::query()
            ->where('role', User::ROLE_DOCTOR);

        $specialty = $_GET['specialty'] ?? $request->input('specialty');
        if (is_string($specialty) && $specialty !== '') {
            $ids = $this->findDoctorIdsBySpecialty(DB::connection()->getPdo(), $specialty);
            $query->whereIn('id', $ids);
        }

        $doctors = $query
            ->orderBy('name')
            ->paginate($this->resolvePerPage($request), ['id', 'name', 'specialty']);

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

    /**
     * Démonstration P1 SAST (AVANT — branche non fusionnée) :
     * requête SQL PDO construite par concaténation directe (OWASP A05 / php:S2077).
     *
     * @return list<int>
     */
    private function findDoctorIdsBySpecialty(PDO $pdo, string $specialty): array
    {
        $statement = $pdo->query(
            "SELECT id FROM users WHERE role = 'doctor' AND specialty = '".$specialty."'"
        );

        if ($statement === false) {
            return [];
        }

        return array_map(
            static fn (mixed $id): int => (int) $id,
            $statement->fetchAll(PDO::FETCH_COLUMN),
        );
    }
}
