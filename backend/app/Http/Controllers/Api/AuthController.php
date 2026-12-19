<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditService;
use App\Services\TotpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function __construct(
        private readonly TotpService $totpService,
        private readonly AuditService $auditService
    ) {}
    public function store(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:128'],
            'mfa_code' => ['nullable', 'string', 'regex:/^\d{6}$/'],
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        // Vérifier si le compte est verrouillé
        if ($user && $user->isLocked()) {
            // Auditer la tentative de connexion sur compte verrouillé
            $this->auditService->logLoginFailed($credentials['email'], 'Compte verrouillé');
            
            // Message générique pour éviter l'énumération de comptes
            return response()->json(['message' => 'Identifiants invalides.'], 401);
        }

        // Vérifier les identifiants
        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            // Auditer l'échec de connexion
            $this->auditService->logLoginFailed($credentials['email']);
            
            // Incrémenter le compteur d'échecs si l'utilisateur existe
            if ($user) {
                $user->incrementFailedLoginAttempts();
                
                // Si le compte vient d'être verrouillé, l'auditer
                if ($user->isLocked()) {
                    $this->auditService->logAccountLocked($user);
                }
            }

            return response()->json(['message' => 'Identifiants invalides.'], 401);
        }

        // Vérifier si le MFA est requis mais non activé pour le personnel
        if ($user->requiresMfa() && ! $user->mfa_enabled) {
            $this->auditService->logLoginFailed($user->email, 'MFA non activé (requis pour le personnel)');
            
            // Jeton limité (15 min) : il ne sert qu'à configurer le MFA.
            // On supprime l'ancien s'il existe, pour n'en garder qu'un.
            $user->tokens()->where('name', 'mfa-setup')->delete();
            $setupToken = $user->createToken('mfa-setup', ['mfa:setup'], now()->addMinutes(15));

            return response()->json([
                'message' => 'L\'authentification à deux facteurs doit être activée pour votre compte.',
                'requires_mfa_setup' => true,
                'setup_token' => $setupToken->plainTextToken,
                'token_type' => 'Bearer',
            ], 403);
        }

        // Vérifier le code MFA si MFA est activé
        if ($user->mfa_enabled) {
            // Si le code MFA n'est pas fourni, demander le code
            if (! isset($credentials['mfa_code'])) {
                return response()->json([
                    'message' => 'Code d\'authentification requis.',
                    'requires_mfa_code' => true,
                ], 403);
            }

            // Vérifier le code TOTP
            if (! $this->totpService->verifyCode($user->mfa_secret, $credentials['mfa_code'])) {
                // Auditer l'échec du code MFA
                $this->auditService->logMfaFailed($user);
                
                // Incrémenter le compteur d'échecs pour code MFA invalide
                $user->incrementFailedLoginAttempts();
                
                // Si le compte vient d'être verrouillé, l'auditer
                if ($user->isLocked()) {
                    $this->auditService->logAccountLocked($user);
                }

                return response()->json([
                    'message' => 'Code d\'authentification invalide.',
                ], 401);
            }
        }

        // Connexion réussie : réinitialiser le compteur d'échecs
        $user->resetFailedLoginAttempts();
        
        // Auditer la connexion réussie
        $this->auditService->logLoginSuccess($user);

        return response()->json([
            'token' => $user->createToken('api')->plainTextToken,
            'token_type' => 'Bearer',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'mfa_enabled' => $user->mfa_enabled,
            ],
        ]);
    }

    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'mfa_enabled' => $user->mfa_enabled,
        ]);
    }

    /**
     * Logout - Revoke current token
     */
    public function destroy(Request $request): JsonResponse
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);

        // Revoke current access token
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Déconnexion réussie.',
        ]);
    }
}
