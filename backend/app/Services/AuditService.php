<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class AuditService
{
    public function __construct(
        private ?Request $request = null
    ) {
        $this->request = $this->request ?? request();
    }

    /**
     * Log a generic event
     */
    public function log(
        string $eventType,
        string $description,
        ?User $user = null,
        ?Model $auditable = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        string $severity = 'info',
        string $status = 'success'
    ): AuditLog {
        return AuditLog::create([
            'user_id' => $user?->id,
            'event_type' => $eventType,
            'auditable_type' => $auditable ? get_class($auditable) : null,
            'auditable_id' => $auditable?->getKey(),
            'description' => $description,
            'old_values' => $oldValues ? $this->sanitizeValues($oldValues) : null,
            'new_values' => $newValues ? $this->sanitizeValues($newValues) : null,
            'ip_address' => $this->request->ip(),
            'user_agent' => $this->request->userAgent(),
            'url' => $this->request->fullUrl(),
            'http_method' => $this->request->method(),
            'severity' => $severity,
            'status' => $status,
        ]);
    }

    /**
     * Log successful login
     */
    public function logLoginSuccess(User $user): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_LOGIN_SUCCESS,
            "User {$user->name} ({$user->email}) logged in successfully",
            $user,
            $user,
            severity: 'info'
        );
    }

    /**
     * Log failed login attempt
     */
    public function logLoginFailed(string $email, string $reason = 'Invalid credentials'): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_LOGIN_FAILED,
            "Failed login attempt for email: {$email}. Reason: {$reason}",
            null,
            null,
            severity: 'warning',
            status: 'failed'
        );
    }

    /**
     * Log user registration
     */
    public function logRegister(User $user): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_REGISTER,
            "New user registered: {$user->name} ({$user->email})",
            $user,
            $user,
            null,
            ['email' => $user->email, 'role' => $user->role],
            severity: 'info'
        );
    }

    /**
     * Log MFA enabled
     */
    public function logMfaEnabled(User $user): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_MFA_ENABLED,
            "MFA enabled for user {$user->name}",
            $user,
            $user,
            severity: 'info'
        );
    }

    /**
     * Log MFA disabled
     */
    public function logMfaDisabled(User $user): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_MFA_DISABLED,
            "MFA disabled for user {$user->name}",
            $user,
            $user,
            severity: 'warning'
        );
    }

    /**
     * Log MFA forced by admin
     */
    public function logMfaForced(User $user, User $admin): AuditLog
    {
        return $this->log(
            'mfa.forced',
            "MFA forced for user {$user->name} by admin {$admin->name}",
            $admin,
            $user,
            severity: 'warning'
        );
    }

    /**
     * Log MFA verification failed
     */
    public function logMfaFailed(User $user): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_MFA_FAILED,
            "MFA verification failed for user {$user->name}",
            $user,
            $user,
            severity: 'warning',
            status: 'failed'
        );
    }

    /**
     * Log account locked
     */
    public function logAccountLocked(User $user): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_ACCOUNT_LOCKED,
            "Account locked for user {$user->name} due to failed login attempts",
            $user,
            $user,
            null,
            [
                'locked_until' => $user->locked_until?->toIso8601String(),
                'failed_login_attempts' => $user->failed_login_attempts,
            ],
            severity: 'critical'
        );
    }

    /**
     * Log account unlocked
     */
    public function logAccountUnlocked(User $user, User $admin): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_ACCOUNT_UNLOCKED,
            "Account unlocked for user {$user->name} by admin {$admin->name}",
            $admin,
            $user,
            severity: 'warning'
        );
    }

    /**
     * Log role change
     */
    public function logRoleChanged(User $user, string $oldRole, string $newRole, User $admin): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_ROLE_CHANGED,
            "Role changed for user {$user->name} from {$oldRole} to {$newRole}",
            $admin,
            $user,
            ['role' => $oldRole],
            ['role' => $newRole],
            severity: 'critical'
        );
    }

    /**
     * Log user created by admin
     */
    public function logUserCreated(User $newUser, User $admin): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_USER_CREATED,
            "User {$newUser->name} created by admin {$admin->name}",
            $admin,
            $newUser,
            null,
            ['name' => $newUser->name, 'email' => $newUser->email, 'role' => $newUser->role],
            severity: 'warning'
        );
    }

    /**
     * Log user updated by admin
     */
    public function logUserUpdated(User $user, array $changes, User $admin): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_USER_UPDATED,
            "User {$user->name} updated by admin {$admin->name}",
            $admin,
            $user,
            $changes['old'] ?? null,
            $changes['new'] ?? null,
            severity: 'info'
        );
    }

    /**
     * Log user deleted by admin
     */
    public function logUserDeleted(User $user, User $admin): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_USER_DELETED,
            "User {$user->name} deleted by admin {$admin->name}",
            $admin,
            $user,
            ['name' => $user->name, 'email' => $user->email, 'role' => $user->role],
            null,
            severity: 'critical'
        );
    }

    /**
     * Log password reset by admin
     */
    public function logPasswordResetByAdmin(User $user, User $admin): AuditLog
    {
        return $this->log(
            'password.reset_by_admin',
            "Password reset for user {$user->name} by admin {$admin->name}",
            $admin,
            $user,
            severity: 'critical'
        );
    }

    /**
     * Log password reset
     */
    public function logPasswordReset(User $user, User $admin): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_PASSWORD_RESET,
            "Password reset for user {$user->name} by admin {$admin->name}",
            $admin,
            $user,
            severity: 'warning'
        );
    }

    /**
     * Log self-service password change (never stores any password value)
     */
    public function logPasswordChanged(User $user): AuditLog
    {
        return $this->log(
            AuditLog::EVENT_PASSWORD_CHANGED,
            "Password changed by user #{$user->id}",
            $user,
            $user,
            null,
            null,
            severity: 'warning'
        );
    }

    /**
     * Get logs for a specific user
     */
    public function getUserLogs(User $user, int $limit = 50): Collection
    {
        return AuditLog::byUser($user)
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Get critical logs
     */
    public function getCriticalLogs(int $days = 7): Collection
    {
        return AuditLog::critical()
            ->recent($days)
            ->orderBy('created_at', 'desc')
            ->get();
    }

    /**
     * Get failed events
     */
    public function getFailedEvents(int $days = 7): Collection
    {
        return AuditLog::failed()
            ->recent($days)
            ->orderBy('created_at', 'desc')
            ->get();
    }

    /**
     * Sanitize sensitive values before storing in audit log
     */
    private function sanitizeValues(array $values): array
    {
        $sensitiveKeys = ['password', 'password_confirmation', 'token', 'mfa_secret', 'secret'];
        
        foreach ($values as $key => $value) {
            if (in_array($key, $sensitiveKeys, true)) {
                $values[$key] = '[REDACTED]';
            }
        }
        
        return $values;
    }
}
