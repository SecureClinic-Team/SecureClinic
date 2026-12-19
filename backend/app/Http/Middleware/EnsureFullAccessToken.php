<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * Refuse les jetons « configuration MFA » (abilities = ['mfa:setup']).
 *
 * Ce jeton limité est remis au personnel qui n'a pas encore activé son MFA :
 * il sert uniquement à appeler /mfa/setup et /mfa/enable, jamais aux données.
 */
class EnsureFullAccessToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->user()?->currentAccessToken();

        // Jeton limité = il peut « mfa:setup » mais n'a pas le droit complet (« * »).
        if ($token instanceof PersonalAccessToken && $token->can('mfa:setup') && ! $token->can('api')) {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }

        return $next($request);
    }
}
