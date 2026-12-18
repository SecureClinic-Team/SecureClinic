<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MedicalAccessLogResource;
use App\Models\MedicalAccessLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class MedicalAccessLogController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);
        abort_unless($user->isAdmin(), 403);

        $logs = MedicalAccessLog::query()
            ->latest('id')
            ->limit(100)
            ->get();

        return MedicalAccessLogResource::collection($logs);
    }
}
