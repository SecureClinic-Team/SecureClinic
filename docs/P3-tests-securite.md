# P3 - Tests de sécurité automatisés

Ce document décrit les tests de sécurité automatisés configurés pour SecureClinic (Backend 1 - Noura).

## 🎯 Objectifs

Garantir que les exigences de sécurité suivantes sont vérifiées automatiquement :

1. **Hachage des mots de passe** : Argon2id uniquement
2. **Rate limiting** : Protection contre les attaques par force brute
3. **Messages d'erreur génériques** : Ne pas révéler d'informations sensibles
4. **Gestion des tokens** : Révocabilité et validation
5. **Protection des endpoints** : Authentification obligatoire
6. **Validation stricte** : Sanitization des entrées

## 🔧 Configuration

### 1. Hachage Argon2id

**Fichier** : `backend/config/hashing.php`

```php
'driver' => 'argon2id',
'argon' => [
    'memory' => 65536,
    'threads' => 1,
    'time' => 4,
],
```

### 2. Rate Limiting

**Fichier** : `backend/routes/api.php`

```php
Route::post('/login', [AuthController::class, 'store'])
    ->middleware('throttle:5,1'); // 5 tentatives par minute
```

### 3. Validation stricte

**Fichier** : `backend/app/Http/Controllers/Api/AuthController.php`

```php
$credentials = $request->validate([
    'email' => ['required', 'email', 'max:255'],
    'password' => ['required', 'string', 'max:128'],
]);
```

## 🧪 Tests automatisés

### Tests de sécurité (SecurityTest.php)

| Test | Description | Vérifie |
|------|-------------|---------|
| `test_passwords_are_hashed_with_argon2id` | Hachage Argon2id | Le hash commence par `$argon2id$` |
| `test_login_endpoint_has_rate_limiting` | Rate limiting actif | 6ème tentative retourne 429 |
| `test_login_errors_are_generic` | Messages génériques | Même message pour email valide/invalide |
| `test_tokens_can_be_revoked` | Révocation des tokens | Token révoqué refuse l'accès |
| `test_protected_endpoints_require_authentication` | Authentification obligatoire | Endpoints protégés retournent 401 |
| `test_passwords_are_never_exposed_in_json_responses` | Pas de fuite de mot de passe | JSON ne contient jamais `password` |
| `test_login_validates_input_strictly` | Validation stricte | Email/password validés correctement |

### Tests des en-têtes de sécurité (SecurityHeadersTest.php)

| Test | Description | Vérifie |
|------|-------------|---------|
| `test_documents_required_security_headers` | Documentation des en-têtes | CSP, X-Frame-Options, X-Content-Type-Options |
| `test_api_does_not_expose_server_information` | Pas d'info serveur | Pas de X-Powered-By, Server |
| `test_debug_mode_should_be_disabled_in_production` | Debug désactivé | APP_DEBUG=false en production |

## 🚀 Exécution des tests

### En local (avec Docker)

```bash
docker compose exec backend php artisan test
```

### En CI/CD

Les tests s'exécutent automatiquement sur chaque PR via GitHub Actions :

```yaml
# .github/workflows/ci.yml
backend-tests:
  - php artisan test
```

### Analyse statique (Larastan)

```bash
docker compose exec backend composer analyse
```

Configuration dans `backend/phpstan.neon` :
- Niveau : 5
- Chemins : `app/`

### Analyse de qualité (SonarQube)

```bash
# Exécuté automatiquement en CI
php artisan test --coverage-clover=coverage.xml
sonar-scanner
```

Configuration dans `sonar-project.properties`.

## 📊 Couverture de code

Les tests de sécurité couvrent :

- ✅ **API2** - Authentification cassée (rate limiting, messages génériques, hachage sécurisé)
- ✅ **API4** - Requêtes sans limite (throttling)
- ✅ **API5** - Fonction d'un autre rôle accessible (authentification obligatoire)

## 🔒 Exigences de sécurité respectées

| Exigence | Implémentation | Test |
|----------|----------------|------|
| Mot de passe haché (Argon2id) | `config/hashing.php` | ✅ `test_passwords_are_hashed_with_argon2id` |
| Verrouillage après 5 échecs | Throttling middleware | ✅ `test_login_endpoint_has_rate_limiting` |
| Messages génériques | AuthController | ✅ `test_login_errors_are_generic` |
| Tokens révocables | Sanctum | ✅ `test_tokens_can_be_revoked` |
| Validation stricte | Request validation | ✅ `test_login_validates_input_strictly` |

## 📝 Prochaines étapes

Pour compléter Backend 1 (Noura), il reste à implémenter :

1. ✅ **Sprint 0** : Tests de sécurité automatisés (ce document)
2. ⏳ **Sprint 1** : Inscription, rôles, verrouillage compte
3. ⏳ **Sprint 2** : MFA obligatoire pour le personnel
4. ⏳ **Sprint 3** : Journal d'audit
5. ⏳ **Sprint 4** : API d'administration

## 🔗 Ressources

- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
- [Laravel Hashing](https://laravel.com/docs/12.x/hashing)
- [Laravel Rate Limiting](https://laravel.com/docs/12.x/routing#rate-limiting)
- [Laravel Sanctum](https://laravel.com/docs/12.x/sanctum)
