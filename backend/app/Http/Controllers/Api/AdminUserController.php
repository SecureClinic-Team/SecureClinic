<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class AdminUserController extends Controller
{
    public function __construct(
        private AuditService $auditService
    ) {}

    /**
     * List all users (paginated)
     */
    public function index(Request $request): JsonResponse
    {
        // Only admin can access
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Action non autorisée. Rôle administrateur requis.'], 403);
        }

        $perPage = $request->input('per_page', 15);
        
        $users = User::orderBy('created_at', 'desc')
            ->paginate($perPage);

        // Remove sensitive fields
        $users->getCollection()->transform(function (User $user) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'mfa_enabled' => $user->mfa_enabled,
                'failed_login_attempts' => $user->failed_login_attempts,
                'locked_until' => $user->locked_until,
                'created_at' => $user->created_at,
            ];
        });

        return response()->json([
            'data' => $users->items(),
            'links' => [
                'first' => $users->url(1),
                'last' => $users->url($users->lastPage()),
                'prev' => $users->previousPageUrl(),
                'next' => $users->nextPageUrl(),
            ],
            'meta' => [
                'current_page' => $users->currentPage(),
                'from' => $users->firstItem(),
                'last_page' => $users->lastPage(),
                'path' => $users->path(),
                'per_page' => $users->perPage(),
                'to' => $users->lastItem(),
                'total' => $users->total(),
            ],
        ]);
    }

    /**
     * Show a specific user
     */
    public function show(Request $request, User $user): JsonResponse
    {
        // Only admin can access
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Action non autorisée. Rôle administrateur requis.'], 403);
        }

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'mfa_enabled' => $user->mfa_enabled,
            'failed_login_attempts' => $user->failed_login_attempts,
            'locked_until' => $user->locked_until,
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ]);
    }

    /**
     * Create a new user
     */
    public function store(Request $request): JsonResponse
    {
        // Only admin can access
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Action non autorisée. Rôle administrateur requis.'], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users'],
            'password' => [
                'required',
                'confirmed',
                Password::min(12)
                    ->letters()
                    ->mixedCase()
                    ->numbers()
                    ->symbols(),
            ],
            'role' => ['required', 'string', Rule::in(UserRole::values())],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);
        
        // Assign role explicitly (not mass-assignable for security)
        $user->role = $validated['role'];
        $user->save();

        // Log user creation
        $this->auditService->logUserCreated($user, $request->user());

        return response()->json([
            'message' => 'Utilisateur créé avec succès.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ], 201);
    }

    /**
     * Update a user
     */
    public function update(Request $request, User $user): JsonResponse
    {
        // Only admin can access
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Action non autorisée. Rôle administrateur requis.'], 403);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:255'],
            'email' => ['sometimes', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'role' => ['sometimes', 'string', Rule::in(UserRole::values())],
        ]);

        $oldValues = $user->only(array_keys($validated));
        $oldRole = $user->role;

        $user->update($validated);

        // If role changed, log it separately
        if (isset($validated['role']) && $oldRole !== $validated['role']) {
            $this->auditService->logRoleChanged($user, $oldRole, $validated['role'], $request->user());
        } else {
            // Log regular update
            $this->auditService->logUserUpdated($user, [
                'old' => $oldValues,
                'new' => $validated,
            ], $request->user());
        }

        return response()->json([
            'message' => 'Utilisateur mis à jour avec succès.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ]);
    }

    /**
     * Delete a user
     */
    public function destroy(Request $request, User $user): JsonResponse
    {
        // Only admin can access
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Action non autorisée. Rôle administrateur requis.'], 403);
        }

        // Admin cannot delete themselves
        if ($user->id === $request->user()->id) {
            return response()->json([
                'message' => 'Vous ne pouvez pas supprimer votre propre compte.',
            ], 400);
        }

        // Log deletion before deleting
        $this->auditService->logUserDeleted($user, $request->user());

        $user->delete();

        return response()->json([
            'message' => 'Utilisateur supprimé avec succès.',
        ]);
    }

    /**
     * Unlock a locked account
     */
    public function unlock(Request $request, User $user): JsonResponse
    {
        // Only admin can access
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Action non autorisée. Rôle administrateur requis.'], 403);
        }

        if (!$user->isLocked()) {
            return response()->json([
                'message' => 'Ce compte n\'est pas verrouillé.',
            ], 400);
        }

        $user->resetFailedLoginAttempts();

        // Log unlock
        $this->auditService->logAccountUnlocked($user, $request->user());

        return response()->json([
            'message' => 'Compte déverrouillé avec succès.',
        ]);
    }

    /**
     * Force MFA for a staff member
     */
    public function forceMfa(Request $request, User $user): JsonResponse
    {
        // Only admin can access
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Action non autorisée. Rôle administrateur requis.'], 403);
        }

        // Can only force MFA for staff
        if (!$user->isStaff()) {
            return response()->json([
                'message' => 'MFA ne peut être forcé que pour le personnel médical.',
            ], 400);
        }

        $user->mfa_enabled = false;
        $user->mfa_secret = null;
        $user->mfa_required = true; // Force MFA setup
        $user->save();

        // Log MFA forced
        $this->auditService->logMfaForced($user, $request->user());

        return response()->json([
            'message' => 'MFA réinitialisé. L\'utilisateur doit le reconfigurer.',
            'user' => [
                'id' => $user->id,
                'mfa_required' => $user->mfa_required,
            ],
        ]);
    }

    /**
     * Reset user password (generate temporary password)
     */
    public function resetPassword(Request $request, User $user): JsonResponse
    {
        // Only admin can access
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Action non autorisée. Rôle administrateur requis.'], 403);
        }

        // Generate a secure temporary password (16 characters)
        $tempPassword = Str::password(16, true, true, true, false);

        $user->password = Hash::make($tempPassword);
        $user->save();

        // Log password reset
        $this->auditService->logPasswordResetByAdmin($user, $request->user());

        return response()->json([
            'message' => 'Mot de passe réinitialisé avec succès.',
            'temporary_password' => $tempPassword,
            'warning' => 'Ce mot de passe temporaire doit être changé immédiatement par l\'utilisateur.',
        ]);
    }
}
