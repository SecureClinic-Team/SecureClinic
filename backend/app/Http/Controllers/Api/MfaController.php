<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AuditService;
use App\Services\TotpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MfaController extends Controller
{
    public function __construct(
        private TotpService $totpService,
        private AuditService $auditService
    ) {
        // Middleware auth:sanctum est appliqué dans les routes
    }

    /**
     * Get MFA status for the authenticated user
     */
    public function status(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'mfa_enabled' => $user->mfa_enabled,
            'mfa_required' => $user->requiresMfa(),
            'is_staff' => $user->isStaff(),
        ]);
    }

    /**
     * Setup MFA - Generate secret and QR code URL
     */
    public function setup(Request $request): JsonResponse
    {
        $user = $request->user();

        // Check if MFA is already enabled
        if ($user->mfa_enabled) {
            return response()->json([
                'message' => 'MFA est déjà activé sur ce compte.',
            ], 400);
        }

        // Generate new secret
        $secret = $this->totpService->generateSecret();
        
        // Save secret but don't enable MFA yet
        $user->mfa_secret = $secret;
        $user->save();

        // Generate QR code URL for authenticator apps
        $qrCodeUrl = $this->totpService->getQrCodeUrl($secret, $user->email);

        return response()->json([
            'message' => 'Scannez ce QR code avec votre application d\'authentification.',
            'secret' => $secret,
            'qr_code_url' => $qrCodeUrl,
        ]);
    }

    /**
     * Enable MFA after verifying the TOTP code
     */
    public function enable(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'regex:/^\d{6}$/'],
        ]);

        $user = $request->user();

        // Check if secret exists
        if (!$user->mfa_secret) {
            return response()->json([
                'message' => 'Aucune configuration MFA en attente. Appelez d\'abord POST /api/mfa/setup.',
            ], 400);
        }

        // Verify the code
        if (!$this->totpService->verifyCode($user->mfa_secret, $validated['code'])) {
            $this->auditService->logMfaFailed($user);
            
            return response()->json([
                'message' => 'Code invalide. Veuillez réessayer.',
            ], 400);
        }

        // Enable MFA
        $user->mfa_enabled = true;
        $user->save();

        // Log MFA enabled
        $this->auditService->logMfaEnabled($user);

        // Le jeton limité a fait son travail : on le supprime, il faut se reconnecter
        // avec le code à 6 chiffres.
        $limited = $user->tokenCan('mfa:setup') && ! $user->tokenCan('api');
        if ($limited) {
            $user->currentAccessToken()->delete();
        }

        return response()->json([
            'message' => 'MFA activé avec succès.',
            'mfa_enabled' => true,
            'relogin_required' => $limited,
        ]);
    }

    /**
     * Disable MFA after verifying the TOTP code
     */
    public function disable(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'regex:/^\d{6}$/'],
        ]);

        $user = $request->user();

        // Check if MFA is enabled
        if (!$user->mfa_enabled) {
            return response()->json([
                'message' => 'MFA n\'est pas activé.',
            ], 400);
        }

        // Staff members cannot disable MFA
        if ($user->requiresMfa()) {
            return response()->json([
                'message' => 'Le personnel médical ne peut pas désactiver MFA.',
            ], 403);
        }

        // Verify the code
        if (!$this->totpService->verifyCode($user->mfa_secret, $validated['code'])) {
            $this->auditService->logMfaFailed($user);
            
            return response()->json([
                'message' => 'Code MFA invalide.',
            ], 400);
        }

        // Disable MFA
        $user->mfa_enabled = false;
        $user->mfa_secret = null;
        $user->save();

        // Log MFA disabled
        $this->auditService->logMfaDisabled($user);

        return response()->json([
            'message' => 'MFA désactivé avec succès.',
            'mfa_enabled' => false,
        ]);
    }
}
