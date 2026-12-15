<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PatientRecordController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->authenticatedUser($request);
        $records = $user->patientRecords()->get(['id', 'title', 'details', 'created_at']);

        return response()->json(['data' => $records]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'details' => ['nullable', 'string', 'max:2000'],
        ]);

        $record = $this->authenticatedUser($request)->patientRecords()->create($validated);

        return response()->json([
            'data' => $record->only(['id', 'title', 'details', 'created_at']),
        ], 201);
    }

    public function show(Request $request, int $record): JsonResponse
    {
        $patientRecord = $this->authenticatedUser($request)
            ->patientRecords()
            ->findOrFail($record, ['id', 'title', 'details', 'created_at']);

        return response()->json(['data' => $patientRecord]);
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);

        return $user;
    }
}
