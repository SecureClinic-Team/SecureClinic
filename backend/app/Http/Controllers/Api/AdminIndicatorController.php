<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminIndicatorController extends Controller
{
    /**
     * Retourne des indicateurs de sécurité agrégés (administrateur uniquement).
     * Aucune donnée nominative (email, nom, adresse IP) n'est exposée.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);
        abort_unless($user->isAdmin(), 403);

        $now = now();
        $since = $now->copy()->subHours(24);
        $staffRoles = UserRole::staffRoles();

        $failedLogins24h = AuditLog::query()
            ->where('event_type', AuditLog::EVENT_LOGIN_FAILED)
            ->where('created_at', '>=', $since)
            ->count();

        $lockedAccounts = User::query()
            ->whereNotNull('locked_until')
            ->where('locked_until', '>', $now)
            ->count();

        $staffTotal = User::query()
            ->whereIn('role', $staffRoles)
            ->count();

        $staffWithMfa = User::query()
            ->whereIn('role', $staffRoles)
            ->where('mfa_enabled', true)
            ->count();

        $mfaCoverage = $staffTotal > 0
            ? (int) round(($staffWithMfa * 100) / $staffTotal)
            : 0;

        $auditEvents24h = AuditLog::query()
            ->where('created_at', '>=', $since)
            ->count();

        return response()->json([
            'data' => [
                'failed_logins_24h' => $failedLogins24h,
                'locked_accounts' => $lockedAccounts,
                'mfa_coverage' => $mfaCoverage,
                'audit_events_24h' => $auditEvents24h,
            ],
        ]);
    }
}
