# 🔧 Dépannage Docker - SecureClinic

## 🚨 Problème actuel

Tu rencontres cette erreur :
```
request returned 500 Internal Server Error for API route
```

Cela signifie que Docker Desktop a un problème de communication avec son API.

---

## ✅ Solutions (dans l'ordre)

### Solution 1 : Redémarrer Docker Desktop

C'est la solution la plus simple et souvent la plus efficace.

1. **Fermer Docker Desktop complètement**
   - Clic droit sur l'icône Docker dans la barre des tâches
   - Cliquer "Quit Docker Desktop"
   - Attendre 10 secondes

2. **Relancer Docker Desktop**
   - Ouvrir Docker Desktop depuis le menu Démarrer
   - Attendre que l'icône dans la barre des tâches indique "Docker Desktop is running"

3. **Vérifier que Docker fonctionne**
   ```powershell
   docker ps
   # Devrait afficher une liste (vide ou avec des conteneurs)
   ```

4. **Réessayer**
   ```powershell
   cd E:\SecureClinic
   docker compose up -d
   ```

---

### Solution 2 : Nettoyer Docker

Si le redémarrage ne suffit pas :

```powershell
# Arrêter tous les conteneurs
docker stop $(docker ps -aq)

# Supprimer tous les conteneurs
docker rm $(docker ps -aq)

# Nettoyer les images non utilisées
docker system prune -a --volumes

# Redémarrer Docker Desktop (voir Solution 1)
```

Puis réessayer :
```powershell
cd E:\SecureClinic
docker compose up -d
```

---

### Solution 3 : Réinitialiser Docker Desktop

**⚠️ ATTENTION : Cela supprimera TOUTES tes données Docker**

1. Ouvrir Docker Desktop
2. Aller dans **Settings** (⚙️)
3. Aller dans **Troubleshoot**
4. Cliquer **Reset to factory defaults**
5. Confirmer
6. Attendre que Docker redémarre
7. Réessayer

---

### Solution 4 : Vérifier les mises à jour

1. Ouvrir Docker Desktop
2. Vérifier s'il y a une mise à jour disponible
3. Si oui, mettre à jour
4. Redémarrer Docker Desktop

---

### Solution 5 : Alternative - Installer PHP localement

Si Docker continue à poser problème, tu peux installer PHP localement.

Voir le fichier **[INSTALL-PHP-WINDOWS.md](INSTALL-PHP-WINDOWS.md)** pour les instructions.

**Avec PHP installé localement :**

```powershell
cd E:\SecureClinic\backend

# Copier .env
copy .env.example .env

# Installer dépendances
composer install

# Générer clé
php artisan key:generate

# Configurer la base de données dans .env
# Puis lancer les migrations
php artisan migrate

# Lancer le serveur
php artisan serve
```

Tu auras besoin d'installer PostgreSQL également (ou utiliser Docker uniquement pour PostgreSQL).

---

## 🔍 Diagnostic détaillé

### Vérifier l'état de Docker

```powershell
# Version Docker
docker --version

# Vérifier que Docker tourne
docker info

# Lister les conteneurs
docker ps

# Lister tous les conteneurs (y compris arrêtés)
docker ps -a
```

### Vérifier les logs Docker

Si Docker Desktop est ouvert :
1. Cliquer sur l'icône Docker
2. Aller dans "Troubleshoot" → "Get logs"
3. Sauvegarder les logs pour analyse

---

## 🐛 Problèmes spécifiques

### Erreur : "The \"tS\" variable is not set"

**Cause** : Le caractère `$` dans les mots de passe `.env` est interprété comme une variable.

**Solution** : J'ai déjà corrigé ça dans ton `.env`. Si le problème persiste, vérifie qu'il n'y a pas de `$` dans les valeurs.

### Erreur : "unable to get image"

**Cause** : Docker ne peut pas accéder aux images ou les construire.

**Solution** :
```powershell
# Reconstruire les images
docker compose build --no-cache

# Puis relancer
docker compose up -d
```

### Erreur : "port already in use"

**Cause** : Le port 8080 est déjà utilisé par une autre application.

**Solution** : Modifier dans `.env` :
```env
NGINX_PORT=8081  # ou 8082, 8083, etc.
```

---

## 📞 Si rien ne fonctionne

### Option A : Utiliser PHP localement (recommandé si Docker bloqué)

Voir **[INSTALL-PHP-WINDOWS.md](INSTALL-PHP-WINDOWS.md)**

Avantages :
- ✅ Plus simple si Docker a des problèmes
- ✅ Pas besoin de Docker pour développer
- ✅ Plus rapide pour les tests

Inconvénients :
- ⚠️ Nécessite installer PHP, Composer, PostgreSQL
- ⚠️ Environnement différent de la production

### Option B : Utiliser WSL2 + Docker

Si Docker Desktop pose problème, tu peux utiliser Docker directement dans WSL2 (Windows Subsystem for Linux).

**Étapes :**
1. Installer WSL2 : `wsl --install`
2. Redémarrer Windows
3. Ouvrir Ubuntu (depuis le menu Démarrer)
4. Installer Docker dans WSL2 :
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   ```
5. Cloner le projet dans WSL2 :
   ```bash
   git clone <url>
   cd SecureClinic
   docker compose up -d
   ```

### Option C : Demander de l'aide

Si vraiment bloquée, tu peux :
1. Prendre des captures d'écran des erreurs
2. Demander de l'aide à Mouad (responsable infrastructure)
3. Ou continuer en installant PHP localement en attendant

---

## ✅ Vérification finale

Une fois Docker opérationnel, tu devrais pouvoir exécuter :

```powershell
cd E:\SecureClinic

# Lancer les services
docker compose up -d

# Vérifier que tout tourne
docker compose ps
# Tu devrais voir :
# - secureclinic-backend (Up)
# - secureclinic-postgres (Up)
# - secureclinic-nginx (Up)
# - secureclinic-frontend (Up)

# Tester l'API
curl http://localhost:8080/api/health
# Réponse attendue : {"status":"ok"}
```

---

## 📚 Ressources

- [Documentation Docker Desktop](https://docs.docker.com/desktop/windows/)
- [Troubleshooting Docker Desktop](https://docs.docker.com/desktop/troubleshoot/overview/)
- [Docker WSL2 Backend](https://docs.docker.com/desktop/windows/wsl/)

---

**Bon courage Noura ! Si Docker continue à poser problème, l'option PHP local est tout aussi valide pour développer. 💪**
