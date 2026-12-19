# 🚀 Démarrage pour Noura - SecureClinic Backend 1

**Dernière mise à jour : 16 décembre 2026 01:57**

---

## 🎯 Statut actuel

- ✅ Code récupéré depuis `main`
- ✅ Branche `feature/backend-auth` créée
- ✅ Fichier `.env` configuré
- ⚠️ **Docker Desktop a des problèmes** (erreur 500 Internal Server Error)

---

## 💡 Solution recommandée : PHP local

Vu que Docker a des soucis, installe PHP localement. C'est plus simple et rapide.

---

## 📦 Installation rapide avec Chocolatey (recommandé)

### Étape 1 : Installer Chocolatey

Ouvrir PowerShell **en tant qu'administrateur** (clic droit → "Exécuter en tant qu'administrateur") :

```powershell
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
```

### Étape 2 : Installer PHP et Composer

Dans le même PowerShell admin :

```powershell
# Installer PHP 8.3
choco install php --version=8.3.0 -y

# Installer Composer
choco install composer -y

# Installer PostgreSQL (optionnel, tu peux utiliser Docker juste pour ça)
choco install postgresql14 -y
```

### Étape 3 : Fermer et rouvrir PowerShell

**Important** : Ferme PowerShell et rouvre-le (pas besoin d'admin cette fois).

### Étape 4 : Vérifier

```powershell
php -v
# Devrait afficher : PHP 8.3.x

composer --version
# Devrait afficher : Composer version x.x.x
```

---

## 🚀 Setup du projet (après installation PHP)

### Étape 1 : Naviguer vers le backend

```powershell
cd E:\SecureClinic\backend
```

### Étape 2 : Créer le fichier .env

```powershell
copy .env.example .env
```

### Étape 3 : Installer les dépendances

```powershell
composer install
```

**Note** : Cela peut prendre 2-3 minutes la première fois.

### Étape 4 : Générer la clé d'application

```powershell
php artisan key:generate
```

### Étape 5 : Configurer la base de données

Éditer `E:\SecureClinic\backend\.env` et modifier ces lignes :

```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1  # ou localhost
DB_PORT=5432
DB_DATABASE=secureclinic
DB_USERNAME=postgres
DB_PASSWORD=ton_mot_de_passe
```

**Options pour PostgreSQL :**

#### Option A : PostgreSQL local (si installé avec Chocolatey)
- Utiliser les valeurs ci-dessus
- Créer la base de données :
  ```powershell
  psql -U postgres
  CREATE DATABASE secureclinic;
  \q
  ```

#### Option B : Docker uniquement pour PostgreSQL
Si tu veux garder Docker juste pour la base de données :
```powershell
docker run -d `
  --name postgres-secureclinic `
  -e POSTGRES_PASSWORD=postgres `
  -e POSTGRES_DB=secureclinic `
  -p 5432:5432 `
  postgres:14
```

### Étape 6 : Exécuter les migrations

```powershell
php artisan migrate
```

### Étape 7 : (Optionnel) Créer les utilisateurs de test

```powershell
php artisan db:seed
```

Cela crée 4 utilisateurs :
- `patient@example.test` / `password123`
- `doctor@example.test` / `password123`
- `secretary@example.test` / `password123`
- `admin@example.test` / `password123`

### Étape 8 : Lancer le serveur

```powershell
php artisan serve
```

**Résultat** : Le serveur démarre sur `http://localhost:8000`

### Étape 9 : Vérifier que ça marche

Dans un autre PowerShell :

```powershell
# Tester l'API
curl http://localhost:8000/api/health

# Réponse attendue : {"status":"ok"}
```

---

## 🧪 Exécuter les tests

```powershell
cd E:\SecureClinic\backend

# Tous les tests
php artisan test

# Tests spécifiques
php artisan test --filter=SecurityTest
```

---

## 📝 Workflow de développement

Maintenant que tout est configuré, voici comment travailler :

### 1. Créer les fichiers du Backend 1

Tu vas créer les fichiers suivants dans ta branche `feature/backend-auth` :

#### Migrations
- `database/migrations/2026_12_15_000000_add_security_fields_to_users_table.php`
- `database/migrations/2026_12_15_000001_create_audit_logs_table.php`

#### Modèles
- `app/Models/AuditLog.php`
- Étendre `app/Models/User.php`

#### Enums
- `app/Enums/UserRole.php`

#### Contrôleurs
- `app/Http/Controllers/Api/RegisterController.php`
- `app/Http/Controllers/Api/MfaController.php`
- `app/Http/Controllers/Api/AdminUserController.php`
- Étendre `app/Http/Controllers/Api/AuthController.php`

#### Services
- `app/Services/TotpService.php`
- `app/Services/AuditService.php`

#### Tests
- `tests/Feature/Api/SecurityTest.php`
- `tests/Feature/Api/SecurityHeadersTest.php`
- `tests/Feature/Api/RoleTest.php`
- `tests/Feature/Api/RegistrationTest.php`
- `tests/Feature/Api/AccountLockoutTest.php`
- `tests/Feature/Api/MfaTest.php`
- `tests/Feature/Api/AuditLogTest.php`
- `tests/Feature/Api/AdminUserControllerTest.php`
- `tests/Unit/TotpServiceTest.php`

#### Configuration
- `config/hashing.php`

### 2. Workflow Git

```powershell
# 1. Vérifier ta branche
git branch
# Devrait afficher : * feature/backend-auth

# 2. Créer/modifier des fichiers
# (éditer les fichiers avec ton éditeur)

# 3. Tester après chaque modification
php artisan test

# 4. Vérifier les changements
git status

# 5. Ajouter les fichiers
git add .

# 6. Committer
git commit -m "feat: add MFA TOTP authentication"

# 7. Pusher
git push origin feature/backend-auth
```

### 3. Vérifier que tout fonctionne

```powershell
# Tests
php artisan test

# Analyse statique
composer analyse

# Vérifier les routes
php artisan route:list
```

---

## 📚 Documentation disponible

Tous les fichiers ont été créés dans notre session précédente. Tu peux les consulter :

### Documentation Backend 1
- **[docs/GUIDE-DEMARRAGE-BACKEND1.md](docs/GUIDE-DEMARRAGE-BACKEND1.md)** ⭐ - Guide complet
- **[docs/BACKEND1-SYNTHESE.md](docs/BACKEND1-SYNTHESE.md)** - Vue d'ensemble
- **[docs/systeme-roles.md](docs/systeme-roles.md)** - Rôles
- **[docs/MFA-TOTP.md](docs/MFA-TOTP.md)** - MFA
- **[docs/journal-audit.md](docs/journal-audit.md)** - Audit
- **[NOURA-RECAP-FINAL.md](NOURA-RECAP-FINAL.md)** - Récapitulatif complet

### Guides d'installation
- **[QUICK-START-DOCKER.md](QUICK-START-DOCKER.md)** - Guide Docker (si tu répares Docker)
- **[INSTALL-PHP-WINDOWS.md](INSTALL-PHP-WINDOWS.md)** - Installation PHP détaillée
- **[TROUBLESHOOTING-DOCKER.md](TROUBLESHOOTING-DOCKER.md)** - Dépannage Docker

---

## 🆘 Problèmes fréquents

### Composer : command not found

Redémarre PowerShell après l'installation.

### PHP : command not found

Redémarre PowerShell après l'installation.

### Erreur : APP_KEY manquante

```powershell
php artisan key:generate
```

### Erreur : connexion PostgreSQL refusée

Vérifie que PostgreSQL tourne :
```powershell
# Si installé localement
Get-Service postgresql*

# Si Docker
docker ps
```

### Tests échouent

```powershell
# Réinitialiser la base de données
php artisan migrate:fresh

# Relancer les tests
php artisan test
```

---

## ✅ Checklist de validation

Avant de commencer à coder :

- [ ] PHP installé (`php -v` fonctionne)
- [ ] Composer installé (`composer --version` fonctionne)
- [ ] PostgreSQL accessible (local ou Docker)
- [ ] `.env` configuré
- [ ] `composer install` exécuté
- [ ] `php artisan key:generate` exécuté
- [ ] `php artisan migrate` exécuté
- [ ] `php artisan serve` fonctionne
- [ ] `curl http://localhost:8000/api/health` retourne `{"status":"ok"}`

---

## 🎉 Prête à commencer !

Une fois tout installé et configuré, tu peux commencer à créer les fichiers du Backend 1.

Toute la documentation est dans `docs/` et tous les exemples de code sont dans les documents.

**Bon développement Noura ! 💪**

---

**Questions ? Relis les documents dans `docs/` ou demande de l'aide à l'équipe.**
