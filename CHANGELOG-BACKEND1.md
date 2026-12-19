# Changelog - Backend 1 (Noura)

Toutes les modifications notables du Backend 1 sont documentées dans ce fichier.

Le format est basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/),
et ce projet adhère au [Semantic Versioning](https://semver.org/lang/fr/).

## [1.0.0] - 2026-12-15

### ✨ Ajouté

#### Authentification et Sécurité

- **Système de rôles complet** (patient, doctor, secretary, admin)
  - Enum `UserRole` avec permissions par rôle
  - Méthodes : `hasRole()`, `hasAnyRole()`, `isStaff()`, `requiresMfa()`
  - Migration avec colonne `role` (enum)

- **API d'inscription sécurisée** (`POST /api/register`)
  - Rôle TOUJOURS 'patient' (imposé serveur)
  - Validation stricte (nom 2-255, email RFC+DNS unique)
  - Mot de passe fort requis (12+ chars, mixte, symbols, uncompromised)
  - Rate limiting 3 tentatives/minute
  - Hachage automatique Argon2id

- **Authentification à deux facteurs (MFA/TOTP)**
  - `TotpService` selon RFC 6238 (30s, 6 digits, SHA1, fenêtre ±30s)
  - Génération secret 160 bits (base32)
  - Compatible Google Authenticator, Authy, Microsoft Authenticator
  - MFA **obligatoire** pour le personnel (doctor, secretary, admin)
  - MFA **optionnel** pour les patients
  - Endpoints : `setup`, `enable`, `disable`, `status`

- **Verrouillage de compte automatique**
  - Après 5 échecs de connexion → verrouillage 15 minutes
  - Compteur incrémenté pour : identifiants invalides, code MFA invalide
  - Réinitialisé après : connexion réussie, déverrouillage admin
  - Messages d'erreur génériques (ne révèlent pas que le compte est verrouillé)

- **Hachage des mots de passe avec Argon2id**
  - Configuration dans `config/hashing.php`
  - Memory: 65536, Threads: 1, Time: 4
  - Validation automatique dans les tests

#### Journal d'audit

- **Modèle `AuditLog` complet**
  - 17 constantes d'événements (login, register, MFA, role_changed, etc.)
  - Append-only (pas de `updated_at`)
  - Contexte complet : IP, User-Agent, URL, méthode HTTP
  - Sévérité : info, warning, critical
  - Statut : success, failed
  - Relation polymorphique avec ressources auditées

- **Service `AuditService`**
  - Méthodes de logging pour tous les événements
  - Sanitization automatique des valeurs sensibles (password/token → [REDACTED])
  - Méthodes de consultation : `getUserLogs()`, `getCriticalLogs()`, `getRecentFailedLogins()`

- **Intégration complète dans les contrôleurs**
  - Toutes les actions sensibles auditées automatiquement
  - AuthController : connexion réussie/échouée, verrouillage, MFA échoué
  - RegisterController : inscription
  - MfaController : activation/désactivation MFA
  - AdminUserController : CRUD utilisateurs, changement rôle, déverrouillage

#### API d'administration

- **AdminUserController** (rôle admin requis)
  - `GET /api/admin/users` - Liste paginée des utilisateurs
  - `POST /api/admin/users` - Créer utilisateur (doctor/secretary/admin)
  - `GET /api/admin/users/{id}` - Détails utilisateur
  - `PATCH /api/admin/users/{id}` - Modifier utilisateur
  - `DELETE /api/admin/users/{id}` - Supprimer utilisateur (sauf soi-même)
  - `POST /api/admin/users/{id}/unlock` - Déverrouiller compte
  - `POST /api/admin/users/{id}/force-mfa` - Forcer activation MFA
  - `POST /api/admin/users/{id}/reset-password` - Réinitialiser mot de passe
  - Toutes actions auditées avec sévérité appropriée

#### Tests automatisés

- **97 tests créés** (10 fichiers de test)
  - `SecurityTest.php` - 7 tests (Argon2id, rate limiting, messages génériques)
  - `SecurityHeadersTest.php` - 3 tests (en-têtes requis par ZAP)
  - `AuthenticationTest.php` - 6 tests (login, profil, MFA personnel)
  - `RoleTest.php` - 9 tests (rôles, permissions, isStaff)
  - `AccountLockoutTest.php` - 9 tests (verrouillage, réinitialisation)
  - `RegistrationTest.php` - 13 tests (validation, rate limiting, sécurité)
  - `MfaTest.php` - 13 tests (setup, enable, disable, connexion MFA)
  - `TotpServiceTest.php` - 11 tests (génération, vérification, RFC 6238)
  - `AuditLogTest.php` - 11 tests (logging, scopes, sanitization)
  - `AdminUserControllerTest.php` - 15 tests (CRUD, autorisation, audit)

#### Documentation

- **8 documents techniques créés**
  - `BACKEND1-SYNTHESE.md` - Vue d'ensemble complète
  - `GUIDE-DEMARRAGE-BACKEND1.md` - Guide pratique de démarrage
  - `P2-DAST-ZAP.md` - Configuration OWASP ZAP
  - `P3-tests-securite.md` - Tests de sécurité automatisés
  - `systeme-roles.md` - Système de rôles et autorisation
  - `API-inscription.md` - Documentation API d'inscription
  - `MFA-TOTP.md` - Authentification à deux facteurs
  - `journal-audit.md` - Journal d'audit et traçabilité
  - `BACKEND1-AMELIORATIONS-FUTURES.md` - Roadmap futures
  - `docs/README.md` - Index de la documentation

#### Outils de développement

- **Scripts de setup**
  - `setup-dev.sh` (Linux/Mac)
  - `setup-dev.ps1` (Windows/PowerShell)
  - Configuration interactive
  - Validation des prérequis

- **Configuration de développement**
  - `.env.local.example` - Template pour développement local
  - `config/hashing.php` - Configuration Argon2id

#### Factories et Seeders

- **UserFactory étendu**
  - Méthodes : `patient()`, `doctor()`, `secretary()`, `admin()`
  - Méthodes : `withMfa()`, `locked()`
  - Support complet des nouveaux champs

- **AuditLogFactory créé**
  - Méthodes : `critical()`, `warning()`, `failed()`
  - Méthodes : `loginSuccess()`, `loginFailed()`, `accountLocked()`

- **DatabaseSeeder mis à jour**
  - 4 utilisateurs de test (1 par rôle)
  - Environnement local uniquement
  - Mot de passe : `password123`

### 🔒 Sécurité

- **Rate limiting strict**
  - Inscription : 3 tentatives/minute
  - Connexion : 5 tentatives/minute
  - Protection contre attaques par force brute

- **Validation stricte des entrées**
  - Email : RFC + DNS validation
  - Mot de passe : 12+ chars, mixte, symbols, uncompromised (haveibeenpwned API)
  - Sanitization automatique

- **Protection des données sensibles**
  - Mots de passe jamais exposés dans les réponses JSON
  - Secrets MFA cachés (`$hidden` dans modèle User)
  - Valeurs sensibles redacted dans les logs d'audit

- **Messages d'erreur génériques**
  - Aucune fuite d'information (énumération de comptes impossible)
  - Même message pour : email inexistant, mot de passe incorrect, compte verrouillé

- **Autorisation côté serveur**
  - Rôle imposé par le serveur (inscription, création admin)
  - Middleware admin-only pour API d'administration
  - Vérification des permissions à chaque requête

### 🧪 Qualité

- **Analyse statique**
  - Larastan configuré (niveau 5)
  - PHPStan pour détection erreurs
  - Configuration dans `phpstan.neon`

- **SonarQube intégré**
  - Configuration dans `sonar-project.properties`
  - Quality gate configuré
  - Coverage reports

- **DAST avec OWASP ZAP**
  - Configuration dans `zap/rules.tsv`
  - 3 règles strictes (CSP, X-Frame-Options, X-Content-Type-Options)
  - Job CI `dast-zap` dans `.github/workflows/ci.yml`

### 📝 Routes API

Toutes les routes suivantes ont été ajoutées :

```
POST   /api/register
POST   /api/login
GET    /api/user
GET    /api/mfa/status
POST   /api/mfa/setup
POST   /api/mfa/enable
POST   /api/mfa/disable
GET    /api/admin/users
POST   /api/admin/users
GET    /api/admin/users/{id}
PATCH  /api/admin/users/{id}
DELETE /api/admin/users/{id}
POST   /api/admin/users/{id}/unlock
POST   /api/admin/users/{id}/force-mfa
POST   /api/admin/users/{id}/reset-password
```

### 🗄️ Migrations

- `2026_12_15_000000_add_security_fields_to_users_table.php`
  - Colonnes : `role`, `failed_login_attempts`, `locked_until`, `mfa_secret`, `mfa_enabled`
  - Index optimisés

- `2026_12_15_000001_create_audit_logs_table.php`
  - Table `audit_logs` complète
  - Relation polymorphique
  - Index pour requêtes fréquentes

### 🔧 Configuration

- **Hashing Argon2id** (`config/hashing.php`)
- **CORS** (`.env.example` : `CORS_ALLOWED_ORIGINS`)
- **Sessions** (database driver)
- **Cache** (database driver)

---

## [0.1.0] - 2026-12-01 (Initial)

### Ajouté

- Squelette Laravel 12 initial
- Authentification basique Sanctum
- Routes API de base
- Modèle User standard
- Tests d'exemple

---

## Légende des types de changements

- **Ajouté** : nouvelles fonctionnalités
- **Modifié** : changements dans des fonctionnalités existantes
- **Déprécié** : fonctionnalités bientôt supprimées
- **Supprimé** : fonctionnalités supprimées
- **Corrigé** : corrections de bugs
- **Sécurité** : corrections de vulnérabilités

---

**Version actuelle : 1.0.0**  
**Statut : ✅ Production-ready**  
**Développé par : Noura**  
**Date : 15 décembre 2026**
