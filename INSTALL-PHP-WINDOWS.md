# Installation PHP sur Windows - Guide rapide

## Option 1 : Installer avec Chocolatey (le plus simple)

### Étape 1 : Installer Chocolatey (si pas déjà installé)

Ouvrir PowerShell **en tant qu'administrateur** et exécuter :

```powershell
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
```

### Étape 2 : Installer PHP 8.3

```powershell
choco install php --version=8.3.0 -y
```

### Étape 3 : Installer Composer

```powershell
choco install composer -y
```

### Étape 4 : Redémarrer PowerShell

Fermer et rouvrir PowerShell pour que les commandes soient disponibles.

### Étape 5 : Vérifier l'installation

```powershell
php -v
composer --version
```

---

## Option 2 : Téléchargement manuel

### Étape 1 : Télécharger PHP

1. Aller sur https://windows.php.net/download/
2. Télécharger **PHP 8.3 Thread Safe (x64)**
3. Extraire dans `C:\php`

### Étape 2 : Configurer PHP

1. Copier `C:\php\php.ini-development` vers `C:\php\php.ini`
2. Éditer `php.ini` et décommenter ces extensions :
```ini
extension=curl
extension=fileinfo
extension=mbstring
extension=openssl
extension=pdo_pgsql
extension=pgsql
extension=sodium
```

### Étape 3 : Ajouter PHP au PATH

1. Rechercher "Variables d'environnement" dans Windows
2. Cliquer sur "Variables d'environnement"
3. Dans "Variables système", trouver `Path`
4. Cliquer "Modifier"
5. Ajouter `C:\php`
6. Cliquer OK partout

### Étape 4 : Installer Composer

1. Télécharger https://getcomposer.org/Composer-Setup.exe
2. Exécuter l'installateur
3. Suivre les instructions

### Étape 5 : Redémarrer PowerShell

### Étape 6 : Vérifier

```powershell
php -v
composer --version
```

---

## Option 3 : Utiliser Docker (si déjà installé)

Si Docker est installé sur ton système, tu peux tout faire via Docker sans installer PHP localement.

### Lancer tous les services

```powershell
# À la racine du projet
docker compose up -d

# Vérifier que les conteneurs tournent
docker compose ps

# Exécuter les commandes dans le conteneur backend
docker compose exec backend php artisan migrate
docker compose exec backend php artisan test
```

---

## ✅ Après l'installation

Une fois PHP et Composer installés, tu peux continuer :

```powershell
cd E:\SecureClinic\backend

# Setup automatique
.\setup-dev.ps1

# Ou manuellement
composer install
php artisan key:generate
php artisan migrate
php artisan test
php artisan serve
```

---

## 🆘 Problèmes courants

### Erreur : extension manquante

Éditer `php.ini` et décommenter les extensions nécessaires (retirer le `;` devant).

### Erreur : APP_KEY manquante

```powershell
php artisan key:generate
```

### Erreur : PostgreSQL introuvable

Soit :
- Installer PostgreSQL localement
- Utiliser Docker : `docker compose up -d postgres`
- Modifier `.env` pour pointer vers une base existante

---

## 📚 Ressources

- [PHP pour Windows](https://windows.php.net/)
- [Composer](https://getcomposer.org/)
- [Chocolatey](https://chocolatey.org/)
- [Docker Desktop pour Windows](https://www.docker.com/products/docker-desktop/)
