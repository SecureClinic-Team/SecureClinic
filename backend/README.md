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
| `POST` | `/api/login` | Non, limite de 5 tentatives/minute | Échange email/mot de passe contre un jeton Sanctum |
| `GET` | `/api/user` | Bearer token | Renvoie l'utilisateur connecté |
| `GET` | `/api/records` | Bearer token | Liste uniquement les dossiers de l'utilisateur |
| `POST` | `/api/records` | Bearer token | Crée un dossier de démonstration appartenant à l'utilisateur |
| `GET` | `/api/records/{id}` | Bearer token | Lit un dossier appartenant à l'utilisateur ; sinon renvoie 404 |

Les dossiers ne contiennent que des données fictives de démonstration. Ne pas y enregistrer de données médicales réelles.

## Tests

```powershell
php artisan test
```

Les tests utilisent SQLite en mémoire et vérifient l'authentification, la validation des entrées et l'isolation des dossiers entre utilisateurs.
