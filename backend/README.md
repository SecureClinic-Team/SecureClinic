# SecureClinic API

Backend minimal de SecureClinic : Laravel 12, PHP 8.3, PostgreSQL et authentification par jeton Sanctum.

## Configuration et démarrage

Copier `.env.example` vers `.env`, renseigner les identifiants PostgreSQL fournis par l'environnement, puis lancer :

```powershell
composer install
php artisan key:generate
php artisan migrate
php artisan serve
```

Dans Docker Compose, `DB_HOST` doit correspondre au nom du service PostgreSQL. `CORS_ALLOWED_ORIGINS` doit contenir l'origine exacte du front web, séparée par des virgules si nécessaire. Ne commitez jamais `.env` ni de mot de passe réel.

Pour tester localement, créer un utilisateur avec `php artisan tinker` et choisir un mot de passe local non réutilisé :

```php
\App\Models\User::create([
    'name' => 'Bachir',
    'email' => 'bachir@example.test',
    'password' => '<mot-de-passe-local-choisi>',
]);
```

Aucun compte ou mot de passe par défaut n'est livré.

## Routes API

| Méthode | Route | Authentification | Description |
|---|---|---|---|
| `GET` | `/api/health` | Non | Vérifie que l'API répond |
| `POST` | `/api/register` | Non, limite de 3 tentatives/minute | Inscription d'un nouvel utilisateur (rôle 'patient' uniquement) |
| `POST` | `/api/login` | Non, limite de 5 tentatives/minute | Échange email/mot de passe contre un jeton Sanctum (+ code MFA si activé) |
| `GET` | `/api/user` | Bearer token | Renvoie l'utilisateur connecté |
| `GET` | `/api/mfa/status` | Bearer token | Vérifie le statut MFA de l'utilisateur |
| `POST` | `/api/mfa/setup` | Bearer token | Génère un secret TOTP et retourne l'URL du QR code |
| `POST` | `/api/mfa/enable` | Bearer token | Active MFA après vérification du code TOTP |
| `POST` | `/api/mfa/disable` | Bearer token | Désactive MFA (patients uniquement) |
| `GET` | `/api/records` | Bearer token | Liste uniquement les dossiers de l'utilisateur |
| `POST` | `/api/records` | Bearer token | Crée un dossier de démonstration appartenant à l'utilisateur |
| `GET` | `/api/records/{id}` | Bearer token | Lit un dossier appartenant à l'utilisateur ; sinon renvoie 404 |
| `GET` | `/api/admin/users` | Bearer token (admin) | Liste tous les utilisateurs (paginé) |
| `POST` | `/api/admin/users` | Bearer token (admin) | Crée un nouvel utilisateur (doctor, secretary, admin) |
| `GET` | `/api/admin/users/{id}` | Bearer token (admin) | Affiche les détails d'un utilisateur |
| `PATCH` | `/api/admin/users/{id}` | Bearer token (admin) | Modifie un utilisateur (nom, email, rôle) |
| `DELETE` | `/api/admin/users/{id}` | Bearer token (admin) | Supprime un utilisateur |
| `POST` | `/api/admin/users/{id}/unlock` | Bearer token (admin) | Déverrouille un compte verrouillé |
| `POST` | `/api/admin/users/{id}/force-mfa` | Bearer token (admin) | Force l'activation MFA pour le personnel |
| `POST` | `/api/admin/users/{id}/reset-password` | Bearer token (admin) | Réinitialise le mot de passe (génère un mot de passe temporaire) |

Les dossiers ne contiennent que des données fictives de démonstration. Ne pas y enregistrer de données médicales réelles.

## Tests

```powershell
php artisan test
composer analyse
```

Les tests utilisent SQLite en mémoire et vérifient l'authentification, la validation des entrées et l'isolation des dossiers entre utilisateurs. Larastan analyse statiquement les fichiers PHP de `app/`; il ne nécessite pas que l'application ou PostgreSQL soit démarré.

Le job SonarQube de la CI utilise les variables de dépôt `SONAR_HOST_URL` et `SONAR_PROJECT_KEY`, ainsi que le secret `SONAR_TOKEN`. L'instance doit être accessible par les runners GitHub et avoir un quality gate configuré.
