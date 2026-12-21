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

        if (isset($_GET['specialty'])) {
            $dsn = (string) config(
                'database.demo_dsn',
                'sqlite:'.(string) config('database.connections.sqlite.database'),
            );
            $ids = $this->findDoctorIdsBySpecialty($dsn);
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
     * requête SQL PDO non préparée (OWASP A05 / SonarCloud phpsecurity:S3649).
     *
     * @return list<int>
     */
    private function findDoctorIdsBySpecialty(string $dsn): array
    {
        $specialty = $_GET['specialty'];
        $pdo = new PDO($dsn);
        $statement = $pdo->query(
            "SELECT id FROM users WHERE role = 'doctor' AND specialty = '".$specialty."'"
        );

        return $statement !== false
            ? array_map(static fn (mixed $id): int => (int) $id, $statement->fetchAll(PDO::FETCH_COLUMN))
            : [];
    }
}
