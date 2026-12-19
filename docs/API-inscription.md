# API d'inscription - POST /api/register

Documentation de l'endpoint d'inscription sécurisée de SecureClinic (Backend 1 - Noura).

## 🎯 Objectif

Permettre aux nouveaux utilisateurs de créer un compte **patient** de manière sécurisée.

## 🔒 Exigences de sécurité respectées

| Exigence | Implémentation |
|----------|----------------|
| **API2 - Rôle imposé par le serveur** | ✅ Le rôle est TOUJOURS 'patient' et ne peut pas être spécifié |
| **Argon2id** | ✅ Hachage automatique via `config/hashing.php` |
| **Validation stricte** | ✅ Nom, email (RFC + DNS), mot de passe fort (12+ caractères) |
| **Mot de passe fort** | ✅ Mixte case, chiffres, symboles, non compromis (haveibeenpwned) |
| **Email unique** | ✅ Vérification de l'unicité avec message générique |
| **Rate limiting** | ✅ 3 inscriptions par minute maximum |
| **Pas de fuite** | ✅ Mot de passe jamais exposé dans les réponses |

## 📡 Endpoint

```
POST /api/register
Content-Type: application/json
```

### Rate Limiting

- **Limite** : 3 tentatives par minute
- **Réponse** : `429 Too Many Requests` si dépassé

## 📥 Requête

### Body (JSON)

```json
{
  "name": "Jean Dupont",
  "email": "jean.dupont@example.com",
  "password": "SecureP@ssw0rd123!",
  "password_confirmation": "SecureP@ssw0rd123!"
}
```

### Champs requis

| Champ | Type | Validation | Description |
|-------|------|------------|-------------|
| `name` | string | 2-255 caractères | Nom complet de l'utilisateur |
| `email` | string | Email RFC/DNS valide, unique, max 255 | Adresse email |
| `password` | string | Min 12 caractères, fort | Mot de passe |
| `password_confirmation` | string | Doit correspondre à `password` | Confirmation du mot de passe |

### Règles du mot de passe

Le mot de passe doit contenir **au minimum** :

- ✅ **12 caractères**
- ✅ **1 lettre minuscule** (a-z)
- ✅ **1 lettre majuscule** (A-Z)
- ✅ **1 chiffre** (0-9)
- ✅ **1 symbole** (!, @, #, $, etc.)
- ✅ **Non compromis** (vérifié via haveibeenpwned API)

#### Exemples de mots de passe valides

```
SecureP@ssw0rd123!
MyStr0ng!P@ssword
C0mpl3x!ty#2024
```

#### Exemples de mots de passe invalides

```
password123         ❌ Pas de majuscule, pas de symbole
Password123         ❌ Pas de symbole
Password!           ❌ Pas de chiffre, trop court
Password123!        ❌ Compromis (trop commun)
```

## 📤 Réponses

### Succès (201 Created)

```json
{
  "message": "Inscription réussie.",
  "token": "1|abcdef123456...",
  "token_type": "Bearer",
  "user": {
    "id": 42,
    "name": "Jean Dupont",
    "email": "jean.dupont@example.com",
    "role": "patient",
    "mfa_enabled": false
  }
}
```

**Notes :**

- Le `token` peut être utilisé immédiatement pour s'authentifier
- Le `role` est TOUJOURS `patient` (imposé par le serveur)
- `mfa_enabled` est `false` par défaut (MFA non obligatoire pour les patients)

### Erreur de validation (422 Unprocessable Entity)

```json
{
  "message": "The name field is required. (and 2 more errors)",
  "errors": {
    "name": [
      "The name field is required."
    ],
    "email": [
      "The email field must be a valid email address."
    ],
    "password": [
      "The password field must be at least 12 characters."
    ]
  }
}
```

### Email déjà utilisé (422 Unprocessable Entity)

```json
{
  "message": "The email has already been taken.",
  "errors": {
    "email": [
      "Cette adresse email ne peut pas être utilisée."
    ]
  }
}
```

**Note :** Message volontairement générique pour éviter l'énumération de comptes.

### Mot de passe compromis (422 Unprocessable Entity)

```json
{
  "message": "The password has been compromised.",
  "errors": {
    "password": [
      "Ce mot de passe est compromis. Veuillez en choisir un autre."
    ]
  }
}
```

### Rate limit dépassé (429 Too Many Requests)

```json
{
  "message": "Too Many Attempts."
}
```

## 🛡️ Sécurité

### Rôle imposé par le serveur (API2, API5)

**❌ Tentative de spécifier un rôle :**

```json
POST /api/register
{
  "name": "Hacker",
  "email": "hacker@example.com",
  "password": "SecureP@ssw0rd123!",
  "password_confirmation": "SecureP@ssw0rd123!",
  "role": "admin"  // ❌ Sera ignoré
}
```

**✅ Résultat :**

```json
{
  "user": {
    "role": "patient"  // ✅ Toujours 'patient'
  }
}
```

Le champ `role` dans la requête est **complètement ignoré**. Seul un administrateur peut modifier le rôle d'un utilisateur via l'API d'administration.

### Hachage Argon2id

```php
// Le mot de passe est automatiquement haché
$user = User::create([
    'password' => 'SecureP@ssw0rd123!',
]);

// Résultat dans la base de données :
// $argon2id$v=19$m=65536,t=4,p=1$...
```

### Messages génériques

Les messages d'erreur sont volontairement **génériques** pour éviter l'énumération de comptes :

```
❌ "Cet email existe déjà."       (révèle l'existence du compte)
✅ "Cette adresse email ne peut pas être utilisée."  (générique)
```

## 🧪 Exemples d'utilisation

### cURL

```bash
# Inscription
curl -X POST http://localhost:8080/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jean Dupont",
    "email": "jean.dupont@example.com",
    "password": "SecureP@ssw0rd123!",
    "password_confirmation": "SecureP@ssw0rd123!"
  }'

# Utiliser le token reçu
TOKEN="1|abcdef123456..."
curl http://localhost:8080/api/user \
  -H "Authorization: Bearer $TOKEN"
```

### JavaScript (Fetch API)

```javascript
// Inscription
const response = await fetch('http://localhost:8080/api/register', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    name: 'Jean Dupont',
    email: 'jean.dupont@example.com',
    password: 'SecureP@ssw0rd123!',
    password_confirmation: 'SecureP@ssw0rd123!',
  }),
});

const data = await response.json();

if (response.ok) {
  // Stocker le token
  localStorage.setItem('token', data.token);
  console.log('Inscription réussie:', data.user);
} else {
  console.error('Erreur:', data.errors);
}
```

### React (avec axios)

```javascript
import axios from 'axios';

const register = async (name, email, password, passwordConfirmation) => {
  try {
    const response = await axios.post('http://localhost:8080/api/register', {
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
    });

    // Stocker le token
    localStorage.setItem('token', response.data.token);
    
    return response.data.user;
  } catch (error) {
    if (error.response?.status === 422) {
      // Erreurs de validation
      console.error('Validation:', error.response.data.errors);
    } else if (error.response?.status === 429) {
      // Rate limit
      console.error('Trop de tentatives. Réessayez plus tard.');
    }
    throw error;
  }
};
```

## 🔗 Flux complet d'inscription

```
1. Frontend : Formulaire d'inscription
   ↓
2. POST /api/register
   ↓
3. Backend : Validation stricte
   - Nom (2-255 caractères)
   - Email (RFC + DNS + unique)
   - Mot de passe (12+, fort, non compromis)
   ↓
4. Backend : Création utilisateur
   - role = 'patient' (imposé)
   - password haché (Argon2id)
   - failed_login_attempts = 0
   - mfa_enabled = false
   ↓
5. Backend : Génération token Sanctum
   ↓
6. Frontend : Réception token + user
   ↓
7. Frontend : Stockage token (localStorage/cookie)
   ↓
8. Frontend : Redirection vers dashboard patient
```

## 📊 Tests automatisés

Tous les tests sont dans `backend/tests/Feature/Api/RegistrationTest.php` :

| Test | Vérifie |
|------|---------|
| `test_a_user_can_register_with_valid_credentials` | Inscription réussie |
| `test_role_is_always_patient_and_cannot_be_specified` | Rôle imposé à 'patient' |
| `test_name_is_required_and_validated` | Validation du nom |
| `test_email_is_required_and_validated` | Validation de l'email |
| `test_email_must_be_unique` | Unicité de l'email |
| `test_password_validation_is_strict` | Mot de passe fort requis |
| `test_password_must_be_confirmed` | Confirmation obligatoire |
| `test_password_is_never_exposed_in_response` | Pas de fuite |
| `test_registration_has_rate_limiting` | Rate limiting actif |
| `test_user_receives_token_after_registration` | Token fonctionnel |
| `test_security_fields_are_initialized_correctly` | Champs sécurité OK |

```bash
# Exécuter les tests
php artisan test --filter=RegistrationTest
```

## 🚀 Déploiement

### Variables d'environnement

Aucune variable spécifique requise pour l'inscription. Les variables générales suffisent :

```env
APP_KEY=...
DB_CONNECTION=pgsql
HASH_DRIVER=argon2id  # Configuré dans config/hashing.php
```

### Rate limiting

Le rate limiting est configuré dans `routes/api.php` :

```php
Route::post('/register', [RegisterController::class, 'store'])
    ->middleware('throttle:3,1');  // 3 tentatives par minute
```

Pour ajuster :

```php
->middleware('throttle:5,1')  // 5 tentatives par minute
->middleware('throttle:10,5') // 10 tentatives par 5 minutes
```

## 📝 Notes importantes

### Utilisateurs de test (local uniquement)

Le seeder crée des comptes de test en environnement **local** :

```bash
php artisan db:seed
```

Ces comptes sont pour **les tests locaux uniquement** et ne doivent **jamais** être utilisés en production.

### MFA (à venir)

Les patients n'ont **pas besoin** d'activer MFA. Seul le personnel (doctor, secretary, admin) doit activer MFA, et ces comptes ne peuvent être créés que par un administrateur.

### Prochaines étapes

1. ✅ **Tâche #3** : API d'inscription (ce document)
2. ⏳ **Tâche #4** : Verrouillage après 5 échecs (déjà implémenté)
3. ⏳ **Tâche #5** : Système MFA (TOTP)
4. ⏳ **Tâche #6** : Journal d'audit
5. ⏳ **Tâche #7** : API d'administration

## 🔗 Références

- [OWASP API2 - Broken Authentication](https://owasp.org/API-Security/editions/2023/en/0xa2-broken-authentication/)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [Laravel Validation](https://laravel.com/docs/12.x/validation)
- [Laravel Password Validation](https://laravel.com/docs/12.x/validation#validating-passwords)
- [Have I Been Pwned API](https://haveibeenpwned.com/API/v3)
