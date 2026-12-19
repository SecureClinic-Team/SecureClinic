<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Laravel\Sanctum\Contracts\HasAbilities;
use Laravel\Sanctum\PersonalAccessToken;

class PasswordController extends Controller
{
    public function __construct(
        private readonly AuditService $auditService
    ) {}

    /**
     * Permet à un utilisateur connecté (jeton complet) de changer son mot de passe.
     * ASVS 4.0.3 V2.1.5 / V2.1.6 : vérification de l'ancien mot de passe, politique forte,
     * refus de réutilisation, révocation des autres jetons et journalisation sans mot de passe.
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $current = $request->validate([
            'current_password' => ['required', 'string', 'max:128'],
        ]);

        if (! Hash::check($current['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Les informations fournies sont invalides.',
            ], 422);
        }

        $validated = $request->validate([
            'password' => ['required', 'string', 'max:128', 'confirmed'],
        ]);

        if (Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => "Le nouveau mot de passe doit être différent de l'ancien.",
            ], 422);
        }

        $request->validate([
            'password' => [
                Password::min(12)
                    ->letters()
                    ->mixedCase()
                    ->numbers()
                    ->symbols()
                    ->uncompromised(),
            ],
        ]);

        DB::transaction(function () use ($user, $validated): void {
            $user->password = Hash::make($validated['password']);
            $user->save();

            /** @var HasAbilities|null $currentToken */
            $currentToken = $user->currentAccessToken();

            if ($currentToken instanceof PersonalAccessToken) {
                $user->tokens()
                    ->whereKeyNot($currentToken->getKey())
                    ->delete();
            } else {
                $user->tokens()->delete();
            }
        });

        $this->auditService->logPasswordChanged($user);

        return response()->json([
            'message' => 'Mot de passe modifié avec succès.',
        ]);
    }
}
