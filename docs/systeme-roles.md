# Système de rôles et autorisation

Ce document décrit le système de rôles implémenté dans SecureClinic (Backend 1 - Noura).

## 🎭 Rôles disponibles

SecureClinic implémente **4 rôles** distincts :

| Rôle | Valeur | Personnel | MFA obligatoire | Description |
|------|--------|-----------|-----------------|-------------|
| **Patient** | `patient` | ❌ Non | ❌ Non | Peut consulter ses propres rendez-vous et dossiers |
| **Médecin** | `doctor` | ✅ Oui | ✅ Oui | Peut créer/modifier des dossiers et ordonnances |
| **Secrétaire** | `secretary` | ✅ Oui | ✅ Oui | Peut gérer les rendez-vous |
| **Administrateur** | `admin` | ✅ Oui | ✅ Oui | Peut gérer les utilisateurs et le système |

## 🔒 Exigences de sécurité

### Rôle imposé par le serveur (API2, API5)

- ✅ Le rôle est **assigné côté serveur** uniquement
- ✅ Le rôle ne peut **pas être modifié** par l'utilisateur lors de l'inscription
- ✅ Le rôle **par défaut** est `patient`
- ✅ Seul un **administrateur** peut changer le rôle d'un utilisateur

### MFA obligatoire pour le personnel

- ✅ Les rôles `doctor`, `secretary`, `admin` **doivent** avoir MFA activé
- ✅ La connexion est **refusée** si MFA n'est pas activé pour le personnel
- ✅ Les patients ne sont **pas obligés** d'activer MFA

### Verrouillage après 5 échecs (API2, API4)

- ✅ Après **5 échecs** de connexion, le compte est **verrouillé 15 minutes**
- ✅ Le message d'erreur est **générique** (ne révèle pas que le compte est verrouillé)
- ✅ Le compteur est **réinitialisé** après une connexion réussie

## 🏗️ Structure de la base de données

### Table `users` - Nouveaux champs

```sql
-- Migration: 2026_12_15_000000_add_security_fields_to_users_table.php

role ENUM('patient', 'doctor', 'secretary', 'admin') DEFAULT 'patient'
failed_login_attempts TINYINT UNSIGNED DEFAULT 0
locked_until TIMESTAMP NULL
mfa_secret VARCHAR(255) NULL
mfa_enabled BOOLEAN DEFAULT FALSE
```

### Index pour performances

```sql
INDEX idx_role (role)
INDEX idx_email_locked (email, locked_until)
```

## 📋 Modèle User - Méthodes

### Vérification de rôle

```php
// Vérifier un rôle spécifique
$user->hasRole('doctor'); // bool

// Vérifier plusieurs rôles
$user->hasAnyRole(['doctor', 'admin']); // bool

// Vérifier si l'utilisateur est du personnel
$user->isStaff(); // bool (doctor, secretary, admin)
```

### Verrouillage de compte

```php
// Vérifier si le compte est verrouillé
$user->isLocked(); // bool

// Incrémenter les échecs de connexion
$user->incrementFailedLoginAttempts(); // void

// Réinitialiser les échecs après succès
$user->resetFailedLoginAttempts(); // void
```

### MFA

```php
// Vérifier si MFA est requis
$user->requiresMfa(); // bool (true pour le personnel)
```

## 🧪 UserFactory - Méthodes

```php
// Créer des utilisateurs avec différents rôles
User::factory()->patient()->create();
User::factory()->doctor()->create();
User::factory()->secretary()->create();
User::factory()->admin()->create();

// Créer un utilisateur avec MFA activé
User::factory()->doctor()->withMfa()->create();

// Créer un utilisateur verrouillé
User::factory()->locked()->create();

// Créer un utilisateur avec un rôle personnalisé
User::factory()->withRole('admin')->create();
```

## 🎯 Enum UserRole

L'enum `App\Enums\UserRole` fournit une interface type-safe pour les rôles :

```php
use App\Enums\UserRole;

// Accès aux valeurs
UserRole::PATIENT->value;    // 'patient'
UserRole::DOCTOR->value;     // 'doctor'
UserRole::SECRETARY->value;  // 'secretary'
UserRole::ADMIN->value;      // 'admin'

// Vérifier si un rôle est du personnel
UserRole::DOCTOR->isStaff(); // true
UserRole::PATIENT->isStaff(); // false

// Obtenir le label lisible
UserRole::DOCTOR->label(); // 'Médecin'

// Obtenir les permissions
UserRole::DOCTOR->permissions(); // ['view_own_records', 'create_records', ...]

// Obtenir tous les rôles du personnel
UserRole::staffRoles(); // ['doctor', 'secretary', 'admin']

// Obtenir toutes les valeurs
UserRole::values(); // ['patient', 'doctor', 'secretary', 'admin']
```

## 🔐 Flux d'authentification

### 1. Inscription (à implémenter - Tâche #3)

```
POST /api/register
{
  "name": "...",
  "email": "...",
  "password": "..."
}

→ Création avec role='patient' (par défaut)
→ Le rôle ne peut PAS être spécifié par l'utilisateur
```

### 2. Connexion avec verrouillage

```
POST /api/login
{
  "email": "...",
  "password": "..."
}

→ Vérifier si le compte est verrouillé
   ✗ Si verrouillé : retourner "Identifiants invalides." (générique)
   
→ Vérifier les identifiants
   ✗ Si invalides : incrémenter failed_login_attempts
   ✗ Si 5+ échecs : verrouiller 15 minutes
   
→ Vérifier MFA
   ✗ Si personnel et MFA non activé : retourner erreur + requires_mfa_setup
   ✗ Si MFA activé : vérifier le code TOTP (à implémenter)
   
→ Connexion réussie
   ✓ Réinitialiser failed_login_attempts
   ✓ Retourner token + user (avec role, mfa_enabled)
```

### 3. Réponse de connexion

```json
{
  "token": "1|...",
  "token_type": "Bearer",
  "user": {
    "id": 1,
    "name": "Dr. Médecin",
    "email": "doctor@example.test",
    "role": "doctor",
    "mfa_enabled": false
  }
}
```

**Si MFA requis mais non activé :**

```json
{
  "message": "L'authentification à deux facteurs doit être activée pour votre compte.",
  "requires_mfa_setup": true
}
```

## 🛡️ Autorisation côté serveur

### Principe : Tout ce qui n'est pas autorisé est refusé

```php
// Exemple: Seul un admin peut créer un utilisateur avec un rôle spécifique
Route::post('/api/admin/users', function (Request $request) {
    abort_unless($request->user()->hasRole('admin'), 403);
    
    // Créer l'utilisateur avec le rôle spécifié
    $user = User::create([
        'name' => $request->name,
        'email' => $request->email,
        'password' => $request->password,
        'role' => $request->role, // Contrôlé par l'admin
    ]);
    
    return response()->json($user);
})->middleware('auth:sanctum');
```

### Middleware de rôle (à créer si nécessaire)

```php
// app/Http/Middleware/EnsureUserHasRole.php
class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        if (! $request->user()->hasAnyRole($roles)) {
            abort(403, 'Action non autorisée.');
        }
        
        return $next($request);
    }
}

// Utilisation dans les routes
Route::get('/api/admin/users', [AdminController::class, 'index'])
    ->middleware(['auth:sanctum', 'role:admin']);
```

## 📊 Données de test (Seeder)

Le seeder crée automatiquement 4 utilisateurs en environnement **local** :

| Email | Mot de passe | Rôle |
|-------|--------------|------|
| `patient@example.test` | `password123` | patient |
| `doctor@example.test` | `password123` | doctor |
| `secretary@example.test` | `password123` | secretary |
| `admin@example.test` | `password123` | admin |

**⚠️ Ces comptes sont pour les tests locaux uniquement !**

```bash
# Exécuter le seeder
php artisan db:seed
```

## ✅ Tests automatisés

### RoleTest.php

- ✅ Les utilisateurs peuvent avoir différents rôles
- ✅ Le rôle par défaut est `patient`
- ✅ `hasRole()` fonctionne correctement
- ✅ `hasAnyRole()` fonctionne correctement
- ✅ `isStaff()` identifie le personnel
- ✅ `requiresMfa()` est vrai pour le personnel
- ✅ Le secret MFA est toujours caché
- ✅ L'enum `UserRole` fonctionne correctement

### AccountLockoutTest.php

- ✅ Compte verrouillé après 5 échecs
- ✅ Verrouillage dure 15 minutes
- ✅ Compteur réinitialisé après succès
- ✅ Compte verrouillé ne peut pas se connecter
- ✅ Compte déverrouillé automatiquement après expiration
- ✅ Message d'erreur générique pour compte verrouillé

## 🔗 Prochaines étapes

1. ✅ **Tâche #2** : Système de rôles (ce document)
2. ⏳ **Tâche #3** : API d'inscription (`POST /api/register`)
3. ⏳ **Tâche #4** : Verrouillage après 5 échecs (déjà implémenté, à tester)
4. ⏳ **Tâche #5** : Système MFA (TOTP)
5. ⏳ **Tâche #6** : Journal d'audit
6. ⏳ **Tâche #7** : API d'administration

## 📚 Références

- [OWASP API2 - Broken Authentication](https://owasp.org/API-Security/editions/2023/en/0xa2-broken-authentication/)
- [OWASP API5 - Broken Function Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa5-broken-function-level-authorization/)
- [Laravel Authorization](https://laravel.com/docs/12.x/authorization)
- [PHP Enums](https://www.php.net/manual/en/language.enumerations.php)
