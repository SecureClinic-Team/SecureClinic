# 🐳 Quick Start avec Docker - SecureClinic

**Tu n'as PAS besoin d'installer PHP localement !**

Docker va gérer tout ça pour toi.

---

## ✅ Prérequis

- ✅ Docker Desktop installé et démarré
- ✅ Git

C'est tout ! 🎉

---

## 🚀 Démarrage rapide (5 minutes)

### 1. Lancer tous les services

```powershell
cd E:\SecureClinic

# Lancer tous les conteneurs (backend, postgres, nginx, frontend)
docker compose up -d

# Vérifier que tout tourne
docker compose ps
```

**Résultat attendu :**
```
NAME                  STATUS
secureclinic-backend  Up
secureclinic-postgres Up
secureclinic-nginx    Up
secureclinic-frontend Up
```

### 2. Installer les dépendances backend (première fois)

```powershell
# Exécuter Composer dans le conteneur backend
docker compose exec backend composer install

# Générer APP_KEY Laravel
docker compose exec backend php artisan key:generate
```

### 3. Exécuter les migrations

```powershell
docker compose exec backend php artisan migrate
```

### 4. (Optionnel) Créer les utilisateurs de test

```powershell
docker compose exec backend php artisan db:seed
```

Cela crée 4 utilisateurs :
- `patient@example.test` / `password123`
- `doctor@example.test` / `password123`
- `secretary@example.test` / `password123`
- `admin@example.test` / `password123`

### 5. Vérifier que tout fonctionne

```powershell
# Exécuter les tests
docker compose exec backend php artisan test

# Résultat attendu: Tests verts ✅
```

### 6. Accéder à l'application

- **API Backend** : http://localhost:8080/api/health
- **Frontend** : http://localhost:8080/

---

## 🛠️ Commandes utiles

### Travailler avec le backend

```powershell
# Accéder au shell du conteneur backend
docker compose exec backend bash

# Une fois dans le conteneur, tu peux exécuter n'importe quelle commande PHP/Artisan
php artisan migrate
php artisan test
php artisan tinker
composer install
```

### Tests

```powershell
# Tous les tests
docker compose exec backend php artisan test

# Tests spécifiques
docker compose exec backend php artisan test --filter=SecurityTest

# Tests avec coverage
docker compose exec backend php artisan test --coverage
```

### Migrations

```powershell
# Exécuter les migrations
docker compose exec backend php artisan migrate

# Rollback
docker compose exec backend php artisan migrate:rollback

# Réinitialiser complètement la base
docker compose exec backend php artisan migrate:fresh

# Réinitialiser + seeder
docker compose exec backend php artisan migrate:fresh --seed
```

### Logs

```powershell
# Voir les logs de tous les conteneurs
docker compose logs -f

# Logs du backend uniquement
docker compose logs -f backend

# Logs de PostgreSQL
docker compose logs -f postgres
```

### Arrêter/Redémarrer

```powershell
# Arrêter tous les services
docker compose down

# Arrêter ET supprimer les volumes (base de données)
docker compose down -v

# Redémarrer un service spécifique
docker compose restart backend
```

---

## 🔧 Développement avec Docker

### Modifier le code

Les fichiers du projet sont **montés** dans les conteneurs, donc :
1. Tu modifies le code sur ton PC (dans `E:\SecureClinic\backend\`)
2. Les changements sont **immédiatement** visibles dans le conteneur
3. Pas besoin de redémarrer (sauf changements de configuration)

### Exécuter Artisan

```powershell
# Depuis Windows PowerShell
docker compose exec backend php artisan [commande]

# Exemples
docker compose exec backend php artisan route:list
docker compose exec backend php artisan make:controller TestController
docker compose exec backend php artisan make:model Post -m
```

### Installer des packages Composer

```powershell
docker compose exec backend composer require [package]

# Exemple
docker compose exec backend composer require laravel/telescope
```

### Accéder à la base de données

```powershell
# Via psql dans le conteneur
docker compose exec postgres psql -U secureclinic_admin -d secureclinic

# Ou utiliser un client graphique (pgAdmin, DBeaver)
# Host: localhost
# Port: 5432
# Database: secureclinic
# User: secureclinic_admin
# Password: (voir .env POSTGRES_ADMIN_PASSWORD)
```

---

## 🧪 Tester le Backend 1

### 1. Vérifier que le serveur répond

```powershell
curl http://localhost:8080/api/health
```

**Réponse attendue :**
```json
{"status":"ok"}
```

### 2. Tester l'inscription

```powershell
curl -X POST http://localhost:8080/api/register `
  -H "Content-Type: application/json" `
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "SecureP@ssw0rd123!",
    "password_confirmation": "SecureP@ssw0rd123!"
  }'
```

### 3. Tester la connexion

```powershell
curl -X POST http://localhost:8080/api/login `
  -H "Content-Type: application/json" `
  -d '{
    "email": "test@example.com",
    "password": "SecureP@ssw0rd123!"
  }'
```

### 4. Exécuter tous les tests

```powershell
docker compose exec backend php artisan test
```

**Résultat attendu :** 97 tests verts ✅

---

## 📊 Vérifier les fichiers du Backend 1

### Vérifier que tes fichiers sont présents

```powershell
# Les migrations
docker compose exec backend ls -la database/migrations/

# Les contrôleurs
docker compose exec backend ls -la app/Http/Controllers/Api/

# Les tests
docker compose exec backend ls -la tests/Feature/Api/

# Les services
docker compose exec backend ls -la app/Services/
```

**Note :** Si des fichiers manquent (par exemple ceux créés dans notre session), c'est normal car ils n'ont pas encore été committés. Tu vas les créer maintenant dans ta branche `feature/backend-auth`.

---

## 🔄 Workflow Git + Docker

### Travailler sur une branche

```powershell
# 1. Créer/basculer sur ta branche
git checkout -b feature/backend-auth

# 2. Modifier le code (par exemple créer un contrôleur)
# Les fichiers sont dans E:\SecureClinic\backend\

# 3. Vérifier que ça fonctionne dans Docker
docker compose exec backend php artisan test

# 4. Committer
git add .
git commit -m "feat: add MFA TOTP authentication"

# 5. Pusher
git push origin feature/backend-auth
```

---

## 🆘 Problèmes courants

### Conteneur backend ne démarre pas

```powershell
# Voir les logs
docker compose logs backend

# Problème fréquent : APP_KEY manquante
docker compose exec backend php artisan key:generate
docker compose restart backend
```

### Base de données vide après redémarrage

```powershell
# Les données sont perdues si tu fais `docker compose down -v`
# Sans -v, les données persistent

# Réexécuter les migrations
docker compose exec backend php artisan migrate
docker compose exec backend php artisan db:seed
```

### Port 8080 déjà utilisé

Modifier dans `.env` :
```env
NGINX_PORT=8081
```

Puis redémarrer :
```powershell
docker compose down
docker compose up -d
```

### Permissions (Linux/Mac uniquement)

Sur Windows avec Docker Desktop, pas de problème de permissions.

---

## 📚 Prochaines étapes

Maintenant que Docker est configuré, tu peux :

1. **Créer les fichiers du Backend 1** dans ta branche
2. **Exécuter les tests** après chaque modification
3. **Vérifier avec curl** que les endpoints fonctionnent
4. **Committer** régulièrement

Tous les fichiers que tu crées dans `E:\SecureClinic\backend\` seront immédiatement disponibles dans le conteneur Docker.

---

## 💡 Astuces

### Alias PowerShell utiles

Ajouter dans ton profil PowerShell (`$PROFILE`) :

```powershell
function dce { docker compose exec backend $args }
function dca { docker compose exec backend php artisan $args }
function dct { docker compose exec backend php artisan test $args }

# Utilisation :
# dca migrate
# dct --filter=MfaTest
# dce bash
```

### Nettoyer Docker

```powershell
# Nettoyer les conteneurs arrêtés, images non utilisées, etc.
docker system prune -a

# Libérer de l'espace disque
docker volume prune
```

---

**Tu es prêt ! 🚀**

Pas besoin d'installer PHP localement. Tout fonctionne dans Docker.
