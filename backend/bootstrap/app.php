<?php

use App\Http\Middleware\EnsureFullAccessToken;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias(['full.token' => EnsureFullAccessToken::class]);
        $middleware->redirectGuestsTo(
            static fn (Request $request): ?string => $request->is('api/*') ? null : '/'
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            static fn (Request $request, Throwable $e): bool => $request->is('api/*') || $request->expectsJson()
        );

        // OWASP A10 / ASVS V7.4: never leak internal model names, SQL errors, or stack traces on /api/*.
        $exceptions->render(static function (AuthenticationException $e, Request $request): ?JsonResponse {
            if (! $request->is('api/*')) {
                return null;
            }

            return response()->json(['message' => 'Authentification requise.'], 401);
        });

        $exceptions->render(static function (AuthorizationException $e, Request $request): ?JsonResponse {
            if (! $request->is('api/*')) {
                return null;
            }

            return response()->json(['message' => 'Accès refusé.'], 403);
        });

        $exceptions->render(static function (ModelNotFoundException $e, Request $request): ?JsonResponse {
            if (! $request->is('api/*')) {
                return null;
            }

            return response()->json(['message' => 'Ressource introuvable.'], 404);
        });

        $exceptions->render(static function (HttpExceptionInterface $e, Request $request): ?JsonResponse {
            if (! $request->is('api/*')) {
                return null;
            }

            $status = $e->getStatusCode();
            $message = match ($status) {
                401 => 'Authentification requise.',
                403 => 'Accès refusé.',
                404 => 'Ressource introuvable.',
                429 => 'Trop de requêtes. Veuillez réessayer plus tard.',
                default => $status >= 500
                    ? 'Une erreur interne est survenue.'
                    : ($e->getMessage() !== '' ? $e->getMessage() : 'Requête invalide.'),
            };

            return response()->json(['message' => $message], $status, $e->getHeaders());
        });

        $exceptions->render(static function (Throwable $e, Request $request): ?JsonResponse {
            if (! $request->is('api/*') || $e instanceof ValidationException || $e instanceof HttpExceptionInterface) {
                return null;
            }

            if (config('app.debug')) {
                return null;
            }

            return response()->json(['message' => 'Une erreur interne est survenue.'], 500);
        });
    })->create();
