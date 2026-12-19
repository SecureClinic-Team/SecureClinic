# Journal d'audit (Audit Log)

Documentation du système de journalisation d'audit de SecureClinic (Backend 1 - Noura).

## 🎯 Objectifs

- **Traçabilité complète** de toutes les actions sensibles
- **Conformité** réglementaire (RGPD, HIPAA, etc.)
- **Détection d'intrusion** et analyse forensique
- **Responsabilisation** (accountability) des utilisateurs
- **Analyse** des patterns de sécurité

## 🔒 Exigences de sécurité

| Exigence | Implémentation |
|----------|----------------|
| **Append-only** | ✅ Pas de `updated_at`, logs immuables |
| **Exhaustivité** | ✅ Tous les événements sensibles tracés |
| **Context complet** | ✅ IP, User-Agent, URL, méthode HTTP |
| **Protection données sensibles** | ✅ Mots de passe/tokens redacted |
| **Performance** | ✅ Index optimisés pour requêtes fréquentes |
| **Rétention** | ⏳ Politique de rétention à définir |

## 🏗️ Structure de la base de données

### Table `audit_logs`

```sql
CREATE TABLE audit_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    
    -- Utilisateur (nullable pour événements système)
    user_id BIGINT NULL,
    
    -- Type d'événement
    event_type VARCHAR(50) NOT NULL,
    
    -- Ressource concernée (polymorphique)
    auditable_type VARCHAR(255) NULL,
    auditable_id BIGINT NULL,
    
    -- Détails
    description TEXT NOT NULL,
    old_values JSON NULL,
    new_values JSON NULL,
    
    -- Contexte
    ip_address VARCHAR(45) NULL,
    user_agent VARCHAR(255) NULL,
    url VARCHAR(255) NULL,
    http_method VARCHAR(10) NULL,
    
    -- Métadonnées
    severity ENUM('info', 'warning', 'critical') DEFAULT 'info',
    status ENUM('success', 'failed') DEFAULT 'success',
    
    -- Timestamp (append-only, pas de updated_at)
    created_at TIMESTAMP NOT NULL,
    
    -- Index
    INDEX idx_user_created (user_id, created_at),
    INDEX idx_event_created (event_type, created_at),
    INDEX idx_auditable (auditable_type, auditable_id),
    INDEX idx_severity (severity),
    INDEX idx_status (status)
);
```

## 📋 Événements auditésÉvénement | Constante | Sévérité | Quand
|----------|----------|----------|------
| **Connexion réussie** | `EVENT_LOGIN_SUCCESS` | info | Après authentification réussie
| **Connexion échouée** | `EVENT_LOGIN_FAILED` | warning | Identifiants invalides ou MFA échoué
| **Déconnexion** | `EVENT_LOGOUT` | info | Révocation explicite du token
| **Inscription** | `EVENT_REGISTER` | info | Création nouveau compte patient
| **MFA activé** | `EVENT_MFA_ENABLED` | info | Activation 2FA réussie
| **MFA désactivé** | `EVENT_MFA_DISABLED` | warning | Désactivation 2FA (patients uniquement)
| **MFA échoué** | `EVENT_MFA_FAILED` | warning | Code TOTP invalide
| **Compte verrouillé** | `EVENT_ACCOUNT_LOCKED` | critical | Après 5 échecs de connexion
| **Mot de passe changé** | `EVENT_PASSWORD_CHANGED` | warning | Modification mot de passe
| **Dossier consulté** | `EVENT_RECORD_VIEWED` | info | Accès à un dossier patient
| **Dossier créé** | `EVENT_RECORD_CREATED` | info | Création dossier patient
| **Dossier modifié** | `EVENT_RECORD_UPDATED` | warning | Modification dossier patient
| **Dossier supprimé** | `EVENT_RECORD_DELETED` | critical | Suppression dossier patient
| **Utilisateur créé** | `EVENT_USER_CREATED` | warning | Admin crée un utilisateur
| **Utilisateur modifié** | `EVENT_USER_UPDATED` | warning | Admin modifie un utilisateur
| **Utilisateur supprimé** | `EVENT_USER_DELETED` | critical | Admin supprime un utilisateur
| **Rôle changé** | `EVENT_ROLE_CHANGED` | critical | Admin change le rôle d'un utilisateur

## 🔧 Utilisation du service AuditService

### Injection et utilisation

```php
use App\Services\AuditService;

class MyController extends Controller
{
    public function __construct(
        private readonly AuditService $auditService
    ) {}
    
    public function someAction(Request $request)
    {
        $user = $request->user();
        
        // Logger une action
        $this->auditService->logLoginSuccess($user);
    }
}
```

### Méthodes disponibles

#### Authentification

```php
// Connexion réussie
$auditService->logLoginSuccess($user);

// Échec de connexion
$auditService->logLoginFailed('email@example.com', 'Identifiants invalides');

// Déconnexion
$auditService->logLogout($user);

// Inscription
$auditService->logRegister($user);
```

#### MFA

```php
// Activation MFA
$auditService->logMfaEnabled($user);

// Désactivation MFA
$auditService->logMfaDisabled($user);

// Code MFA échoué
$auditService->logMfaFailed($user);
```

#### Sécurité

```php
// Compte verrouillé
$auditService->logAccountLocked($user);

// Mot de passe changé
$auditService->logPasswordChanged($user);
```

#### Dossiers patients

```php
// Dossier consulté
$auditService->logRecordViewed($user, $patientRecord);

// Dossier créé
$auditService->logRecordCreated($user, $patientRecord);

// Dossier modifié
$auditService->logRecordUpdated($user, $patientRecord, [
    'old' => ['diagnosis' => 'Old value'],
    'new' => ['diagnosis' => 'New value'],
]);

// Dossier supprimé
$auditService->logRecordDeleted($user, $patientRecord);
```

#### Administration

```php
// Changement de rôle
$auditService->logRoleChanged(
    $admin,
    $targetUser,
    'patient',
    'doctor'
);
```

### Méthode générique

```php
// Pour des événements personnalisés
$auditService->log(
    eventType: 'custom.event',
    description: 'Description de l\'événement',
    user: $user,
    auditable: $someModel,
    oldValues: ['field' => 'old value'],
    newValues: ['field' => 'new value'],
    severity: 'warning', // info, warning, critical
    status: 'success'    // success, failed
);
```

## 📊 Consultation des logs

### Récupérer les logs d'un utilisateur

```php
$logs = $auditService->getUserLogs($user, limit: 50);

foreach ($logs as $log) {
    echo "{$log->created_at}: {$log->event_type} - {$log->description}\n";
}
```

### Récupérer les logs critiques

```php
// Logs critiques des 7 derniers jours
$criticalLogs = $auditService->getCriticalLogs(days: 7, limit: 100);
```

### Récupérer les échecs de connexion récents

```php
// Échecs de connexion des dernières 24h
$failedLogins = $auditService->getRecentFailedLogins(hours: 24);
```

### Requêtes personnalisées avec Eloquent

```php
use App\Models\AuditLog;

// Logs d'un utilisateur spécifique
$logs = AuditLog::byUser($userId)
    ->orderBy('created_at', 'desc')
    ->paginate(20);

// Logs d'un type d'événement
$loginLogs = AuditLog::byEventType(AuditLog::EVENT_LOGIN_SUCCESS)
    ->recent(days: 30)
    ->get();

// Logs critiques échoués
$criticalFailed = AuditLog::critical()
    ->failed()
    ->recent(days: 7)
    ->get();

// Logs pour une ressource spécifique
$recordLogs = AuditLog::where('auditable_type', PatientRecord::class)
    ->where('auditable_id', $recordId)
    ->orderBy('created_at', 'desc')
    ->get();
```

## 🛡️ Protection des données sensibles

Le service **nettoie automatiquement** les valeurs sensibles avant stockage :

```php
// Ces champs sont automatiquement redacted
$sensitiveKeys = [
    'password',
    'password_confirmation',
    'token',
    'access_token',
    'refresh_token',
    'api_token',
    'mfa_secret',
    'remember_token',
    'two_factor_secret',
];
```

**Exemple :**

```php
$auditService->log(
    'test.event',
    'Test',
    oldValues: [
        'email' => 'user@example.com',
        'password' => 'secret123',  // ← Sera redacted
    ]
);

// En base :
// old_values: {"email": "user@example.com", "password": "[REDACTED]"}
```

## 📈 Analyses et alertes

### Détecter des patterns suspects

```php
// Échecs de connexion multiples depuis la même IP
$suspiciousIp = AuditLog::where('event_type', AuditLog::EVENT_LOGIN_FAILED)
    ->where('ip_address', $ipAddress)
    ->where('created_at', '>=', now()->subHour())
    ->count();

if ($suspiciousIp > 10) {
    // Alerter l'administrateur
}
```

```php
// Accès anormal aux dossiers
$accessCount = AuditLog::where('user_id', $userId)
    ->where('event_type', AuditLog::EVENT_RECORD_VIEWED)
    ->where('created_at', '>=', now()->subDay())
    ->count();

if ($accessCount > 100) {
    // Comportement suspect
}
```

### Dashboard administrateur

```php
// Statistiques du jour
$todayStats = [
    'logins' => AuditLog::byEventType(AuditLog::EVENT_LOGIN_SUCCESS)
        ->where('created_at', '>=', now()->startOfDay())
        ->count(),
    
    'failures' => AuditLog::failed()
        ->where('created_at', '>=', now()->startOfDay())
        ->count(),
    
    'critical' => AuditLog::critical()
        ->where('created_at', '>=', now()->startOfDay())
        ->count(),
];
```

## 🔍 Exemples de logs

### Connexion réussie

```json
{
  "id": 1,
  "user_id": 42,
  "event_type": "login.success",
  "auditable_type": "App\\Models\\User",
  "auditable_id": 42,
  "description": "Connexion réussie pour doctor@example.com",
  "old_values": null,
  "new_values": null,
  "ip_address": "192.168.1.100",
  "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)...",
  "url": "http://localhost:8080/api/login",
  "http_method": "POST",
  "severity": "info",
  "status": "success",
  "created_at": "2026-12-15T10:30:00Z"
}
```

### Changement de rôle

```json
{
  "id": 2,
  "user_id": 1,
  "event_type": "user.role_changed",
  "auditable_type": "App\\Models\\User",
  "auditable_id": 42,
  "description": "Admin a changé le rôle de user@example.com de patient à doctor",
  "old_values": {"role": "patient"},
  "new_values": {"role": "doctor"},
  "ip_address": "192.168.1.100",
  "user_agent": "Mozilla/5.0...",
  "url": "http://localhost:8080/api/admin/users/42",
  "http_method": "PATCH",
  "severity": "critical",
  "status": "success",
  "created_at": "2026-12-15T10:35:00Z"
}
```

## ✅ Tests automatisés

Tous les tests sont dans `backend/tests/Feature/Api/AuditLogTest.php` :

- ✅ Connexion réussie auditée
- ✅ Connexion échouée auditée
- ✅ Inscription auditée
- ✅ MFA activé/désactivé audité
- ✅ Verrouillage compte audité
- ✅ Échec code MFA audité
- ✅ Logs contiennent IP/User-Agent
- ✅ Scopes fonctionnent
- ✅ Valeurs sensibles nettoyées
- ✅ Logs en append-only

```bash
# Exécuter les tests
php artisan test --filter=AuditLogTest
```

## 📝 Politique de rétention (à définir)

**Recommandations :**

- **Logs info** : 90 jours
- **Logs warning** : 1 an
- **Logs critical** : 3 ans minimum

**Implémentation (à ajouter) :**

```php
// Commande artisan pour purger les vieux logs
php artisan audit:clean --days=90 --severity=info
```

## 🚀 API d'administration (à implémenter - Tâche #7)

Endpoints pour consulter les logs (réservés aux admins) :

```
GET /api/admin/audit-logs
GET /api/admin/audit-logs/user/{userId}
GET /api/admin/audit-logs/critical
GET /api/admin/audit-logs/failed-logins
```

## 🔗 Prochaines étapes

1. ✅ **Tâche #6** : Journal d'audit (ce document)
2. ⏳ **Tâche #7** : API d'administration (consulter les logs)
3. ⏳ **Amélioration** : Exporter les logs (CSV, JSON)
4. ⏳ **Amélioration** : Alertes en temps réel (WebSocket)
5. ⏳ **Amélioration** : Politique de rétention automatique
6. ⏳ **Amélioration** : Dashboard de visualisation

## 📚 Références

- [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- [RGPD - Article 30 (Registre des activités de traitement)](https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4#Article30)
- [HIPAA Audit Log Requirements](https://www.hhs.gov/hipaa/for-professionals/security/guidance/audit-log-guidance/index.html)
- [Laravel Eloquent Relationships](https://laravel.com/docs/12.x/eloquent-relationships)
