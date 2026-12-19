# Guide de démarrage - Backend 1

Guide pratique pour démarrer avec le Backend 1 de SecureClinic.

## 🚀 Installation et configuration

### Prérequis

- PHP 8.3+
- Composer
- PostgreSQL 14+
- Docker et Docker Compose (recommandé)

### Étape 1 : Configuration de l'environnement

```bash
cd backend

# Copier le fichier d'environnement
cp .env.example .env

# Éditer .env et configurer les variables
# APP_KEY sera généré automatiquement
# DB_* : configurer PostgreSQL
# CORS_ALLOWED_ORIGINS : ajouter l'URL du frontend
```

### Étape 2 : Installation des dépendances

```bash
composer install
```

### Étape 3 : Génération de la clé d'application

```bash
php artisan key:generate
```

### Étape 4 : Exécution des migrations

```bash
php artisan migrate
```

### Étape 5 : Seeder (optionnel, développement uniquement)

```bash
# Crée 4 utilisateurs de test (1 par rôle)
php artisan db:seed
```

### Étape 6 : Lancer le serveur

#### Option A : Serveur local

```bash
php artisan serve
```

L'API sera accessible sur `http://localhost:8000`

#### Option B : Docker Compose (recommandé)

```bash
# À la racine du projet
docker compose up -d

# Vérifier les logs
docker compose logs backend

# Accéder au conteneur
docker compose exec backend bash
```

L'API sera accessible sur `http://localhost:8080`

---

## 🧪 Tests

### Exécuter tous les tests

```bash
php artisan test
```

### Exécuter des tests spécifiques

```bash
# Tests de sécurité
php artisan test --filter=SecurityTest

# Tests MFA
php artisan test --filter=MfaTest

# Tests d'administration
php artisan test --filter=AdminUserControllerTest

# Tests avec coverage (nécessite Xdebug)
php artisan test --coverage
```

### Analyse statique (Larastan)

```bash
composer analyse
```

---

## 📡 Utilisation de l'API

### 1. Inscription d'un patient

```bash
curl -X POST http://localhost:8080/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jean Dupont",
    "email": "jean.dupont@example.com",
    "password": "SecureP@ssw0rd123!",
    "password_confirmation": "SecureP@ssw0rd123!"
  }'
```

**Réponse :**
```json
{
  "message": "Inscription réussie.",
  "token": "1|abcdef...",
  "token_type": "Bearer",
  "user": {
    "id": 1,
    "name": "Jean Dupont",
    "email": "jean.dupont@example.com",
    "role": "patient",
    "mfa_enabled": false
  }
}
```

### 2. Connexion

```bash
curl -X POST http://localhost:8080/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jean.dupont@example.com",
    "password": "SecureP@ssw0rd123!"
  }'
```

### 3. Consulter son profil

```bash
TOKEN="votre_token"

curl -X GET http://localhost:8080/api/user \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Activer MFA (optionnel pour patients)

#### Étape 1 : Setup

```bash
curl -X POST http://localhost:8080/api/mfa/setup \
  -H "Authorization: Bearer $TOKEN"
```

**Réponse :**
```json
{
  "message": "Scannez ce QR code avec votre application d'authentification.",
  "secret": "JBSWY3DPEHPK3PXP",
  "qr_code_url": "otpauth://totp/SecureClinic:jean.dupont@example.com?secret=..."
}
```

#### Étape 2 : Scanner le QR code

Utiliser Google Authenticator, Authy ou Microsoft Authenticator pour scanner le QR code.

#### Étape 3 : Activer avec le code TOTP

```bash
curl -X POST http://localhost:8080/api/mfa/enable \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "123456"
  }'
```

### 5. Connexion avec MFA

```bash
curl -X POST http://localhost:8080/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jean.dupont@example.com",
    "password": "SecureP@ssw0rd123!",
    "mfa_code": "123456"
  }'
```

---

## 👨‍💼 API d'administration

### Connexion en tant qu'admin

```bash
# Utiliser un compte admin du seeder
curl -X POST http://localhost:8080/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.test",
    "password": "password123"
  }'

ADMIN_TOKEN="token_admin"
```

### Lister les utilisateurs

```bash
curl -X GET http://localhost:8080/api/admin/users \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Créer un médecin

```bash
curl -X POST http://localhost:8080/api/admin/users \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. Marie Martin",
    "email": "marie.martin@example.com",
    "password": "SecureP@ssw0rd123!",
    "password_confirmation": "SecureP@ssw0rd123!",
    "role": "doctor"
  }'
```

### Modifier un utilisateur

```bash
curl -X PATCH http://localhost:8080/api/admin/users/5 \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. Marie Dupont",
    "role": "secretary"
  }'
```

### Déverrouiller un compte

```bash
curl -X POST http://localhost:8080/api/admin/users/5/unlock \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Réinitialiser le mot de passe

```bash
curl -X POST http://localhost:8080/api/admin/users/5/reset-password \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

**Réponse :**
```json
{
  "message": "Mot de passe réinitialisé avec succès.",
  "temporary_password": "Xy8!mK3@pL9#qR2$",
  "warning": "Ce mot de passe temporaire doit être changé immédiatement par l'utilisateur."
}
```

### Supprimer un utilisateur

```bash
curl -X DELETE http://localhost:8080/api/admin/users/5 \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 🔍 Consulter les logs d'audit

### Via Tinker

```bash
php artisan tinker
```

```php
// Logs récents
\App\Models\AuditLog::orderBy('created_at', 'desc')->limit(10)->get();

// Logs d'un utilisateur
\App\Models\AuditLog::where('user_id', 1)->get();

// Logs critiques
\App\Models\AuditLog::where('severity', 'critical')->get();

// Échecs de connexion récents
\App\Models\AuditLog::where('event_type', 'login.failed')
    ->where('created_at', '>=', now()->subDay())
    ->get();
```

### Via le service AuditService

```php
$auditService = app(\App\Services\AuditService::class);

// Logs d'un utilisateur
$user = \App\Models\User::find(1);
$logs = $auditService->getUserLogs($user, 50);

// Logs critiques
$criticalLogs = $auditService->getCriticalLogs(7, 100);

// Échecs de connexion récents
$failedLogins = $auditService->getRecentFailedLogins(24);
```

---

## 🛠️ Dépannage

### Problème : APP_KEY manquante

```bash
php artisan key:generate
```

### Problème : Erreur de connexion PostgreSQL

Vérifier dans `.env` :
```env
DB_CONNECTION=pgsql
DB_HOST=postgres  # ou 127.0.0.1 en local
DB_PORT=5432
DB_DATABASE=secureclinic
DB_USERNAME=secureclinic_app
DB_PASSWORD=votre_mot_de_passe
```

### Problème : Tests échouent

```bash
# Vérifier que les migrations sont à jour
php artisan migrate:fresh

# Vérifier la configuration de test
cat phpunit.xml

# Lancer les tests en mode verbose
php artisan test --verbose
```

### Problème : Larastan échoue

```bash
# Vérifier la configuration
cat phpstan.neon

# Installer les dépendances manquantes
composer install --dev

# Lancer avec plus de détails
./vendor/bin/phpstan analyse --no-progress
```

### Problème : MFA ne fonctionne pas

Vérifier que l'horloge système est correcte :
```bash
date
```

Le TOTP nécessite une horloge synchronisée (tolérance ±30 secondes).

---

## 📚 Documentation complète

Tous les documents sont dans `docs/` :

1. **BACKEND1-SYNTHESE.md** - Synthèse complète du Backend 1
2. **P2-DAST-ZAP.md** - Configuration OWASP ZAP
3. **P3-tests-securite.md** - Tests de sécurité automatisés
4. **systeme-roles.md** - Système de rôles et autorisation
5. **API-inscription.md** - Documentation API d'inscription
6. **MFA-TOTP.md** - Authentification à deux facteurs
7. **journal-audit.md** - Journal d'audit et traçabilité
8. **GUIDE-DEMARRAGE-BACKEND1.md** - Ce guide

---

## 🔐 Bonnes pratiques de sécurité

### En développement

- ✅ Utiliser `.env.example` comme modèle
- ✅ Ne **jamais** committer `.env`
- ✅ Utiliser des mots de passe **différents** pour chaque environnement
- ✅ Activer `APP_DEBUG=true` uniquement en local

### En production

- ✅ `APP_DEBUG=false` **obligatoire**
- ✅ `APP_ENV=production`
- ✅ HTTPS obligatoire (TLS)
- ✅ Mots de passe forts et uniques
- ✅ Sauvegardes régulières de la base de données
- ✅ Monitoring des logs d'audit
- ✅ MFA activé pour **tout** le personnel

---

## 🧑‍💻 Pour les développeurs

### Structure du code

```
backend/
├── app/
│   ├── Enums/
│   │   └── UserRole.php          # Énumération des rôles
│   ├── Http/Controllers/Api/
│   │   ├── AuthController.php    # Connexion
│   │   ├── RegisterController.php # Inscription
│   │   ├── MfaController.php     # MFA TOTP
│   │   └── AdminUserController.php # Administration
│   ├── Models/
│   │   ├── User.php              # Modèle utilisateur
│   │   └── AuditLog.php          # Modèle journal d'audit
│   └── Services/
│       ├── TotpService.php       # Service TOTP (RFC 6238)
│       └── AuditService.php      # Service d'audit
├── config/
│   └── hashing.php               # Configuration Argon2id
├── database/
│   ├── factories/
│   │   ├── UserFactory.php       # Factory utilisateur
│   │   └── AuditLogFactory.php   # Factory audit
│   ├── migrations/
│   │   ├── 2026_12_15_000000_add_security_fields_to_users_table.php
│   │   └── 2026_12_15_000001_create_audit_logs_table.php
│   └── seeders/
│       └── DatabaseSeeder.php    # Utilisateurs de test
├── routes/
│   └── api.php                   # Routes API
└── tests/
    ├── Feature/Api/
    │   ├── SecurityTest.php
    │   ├── AuthenticationTest.php
    │   ├── RegistrationTest.php
    │   ├── RoleTest.php
    │   ├── AccountLockoutTest.php
    │   ├── MfaTest.php
    │   ├── AuditLogTest.php
    │   └── AdminUserControllerTest.php
    └── Unit/
        └── TotpServiceTest.php
```

### Ajouter un nouvel événement d'audit

1. Ajouter la constante dans `AuditLog` :
```php
public const EVENT_MY_EVENT = 'my.event';
```

2. Ajouter la méthode dans `AuditService` :
```php
public function logMyEvent(User $user): AuditLog
{
    return $this->log(
        AuditLog::EVENT_MY_EVENT,
        "Description de l'événement",
        $user,
        severity: 'info'
    );
}
```

3. Utiliser dans le contrôleur :
```php
$this->auditService->logMyEvent($user);
```

### Ajouter un nouveau rôle

1. Ajouter dans la migration :
```php
$table->enum('role', ['patient', 'doctor', 'secretary', 'admin', 'nouveau_role']);
```

2. Ajouter dans `UserRole` enum :
```php
case NOUVEAU_ROLE = 'nouveau_role';
```

3. Mettre à jour les tests et factories.

---

## 🎓 Ressources

### Laravel

- [Documentation Laravel 12.x](https://laravel.com/docs/12.x)
- [Laravel Sanctum](https://laravel.com/docs/12.x/sanctum)
- [Laravel Testing](https://laravel.com/docs/12.x/testing)

### Sécurité

- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [RFC 6238 - TOTP](https://tools.ietf.org/html/rfc6238)

### Outils

- [Larastan](https://github.com/larastan/larastan)
- [OWASP ZAP](https://www.zaproxy.org/)
- [SonarQube](https://www.sonarqube.org/)

---

## ✅ Checklist de mise en production

Avant de déployer en production :

- [ ] `APP_DEBUG=false` dans `.env`
- [ ] `APP_ENV=production` dans `.env`
- [ ] HTTPS configuré (certificat TLS valide)
- [ ] Nginx configuré avec en-têtes de sécurité
- [ ] Base de données PostgreSQL sécurisée (mots de passe forts)
- [ ] Variables d'environnement sensibles protégées
- [ ] Logs configurés (rotation, monitoring)
- [ ] Sauvegardes automatiques activées
- [ ] Tests passent (100% verts)
- [ ] Larastan passe (niveau 5)
- [ ] SonarQube quality gate OK
- [ ] DAST ZAP sans vulnérabilités critiques
- [ ] MFA activé pour **tout** le personnel
- [ ] Politique de rétention des logs configurée
- [ ] Monitoring et alertes configurés

---

**Bon développement ! 🚀**
