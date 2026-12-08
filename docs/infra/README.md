# Infrastructure locale de SecureClinic

## Architecture

```mermaid
flowchart LR
    C[Navigateur ou client API] -->|HTTP local ou HTTPS| N[Nginx et fichiers React]
    N -->|FastCGI sur app| L[Laravel PHP-FPM]
    L -->|SQL sur db, rôle applicatif| P[(PostgreSQL)]
    M[Migration Laravel] -->|SQL sur db, rôle de migration| P
```

Nginx sert le build Vite et redirige les routes React vers `index.html`. Les URI `/api` et `/api/…` passent par le contrôleur Laravel `public/index.php`. Les fichiers manquants sous `/assets/` répondent 404. L’API existante répond sur `/api/health`. Le contrôle Compose de Laravel vérifie également l’ouverture de PHP-FPM et une connexion SQL avec le compte applicatif.

Le réseau `edge` porte la publication Nginx. Le réseau interne `app` relie Nginx à PHP-FPM. Le réseau interne `db` relie Laravel et son service ponctuel de migration à PostgreSQL. PostgreSQL et PHP-FPM n’ont aucun port publié sur l’hôte.

## Démarrage

Installer Docker avec Compose v2.24.4 ou supérieur. Le checkout doit contenir `backend/composer.lock` et `frontend/package-lock.json`. Les sources sont fournies par les PR [#37](https://github.com/SecureClinic-Team/SecureClinic/pull/37) et [#42](https://github.com/SecureClinic-Team/SecureClinic/pull/42).

1. Copier `.env.example` vers `.env`.
2. Générer quatre valeurs indépendantes et les reporter dans `.env`. Avec OpenSSL, utiliser `openssl rand -base64 32` pour la clé Laravel précédée de `base64:`, puis `openssl rand -hex 32` trois fois pour les mots de passe. Sous PowerShell, cette commande génère une valeur Base64 à chaque exécution.

   ```powershell
   $bytes = [byte[]]::new(32)
   $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
   $rng.GetBytes($bytes)
   $rng.Dispose()
   [Convert]::ToBase64String($bytes)
   ```

3. Démarrer la pile. Le service `migrate` doit sortir avec le code 0 avant le démarrage de Laravel.

   ```sh
   docker compose config --quiet
   docker compose up -d --build --wait
   docker compose ps -a
   curl -fsS http://127.0.0.1:8080/api/health
   docker compose exec backend php artisan migrate:status
   ```

Ouvrir `http://127.0.0.1:8080`. Sous Windows PowerShell, utiliser `curl.exe` pour la commande HTTP. Pour arrêter les services en conservant les données, utiliser `docker compose down`. Une suppression du volume `postgres-data` efface les données.

| Variable | Usage |
| --- | --- |
| `APP_KEY` | Clé de chiffrement Laravel générée une seule fois par environnement. |
| `APP_ENV`, `APP_URL` | Nom d’environnement et URL publique exacte. L’origine CORS reprend `APP_URL`. |
| `NGINX_BIND_IP`, `NGINX_PORT` | Adresse d’écoute et port hôte. L’HTTP local utilise `127.0.0.1:8080` par défaut. |
| `POSTGRES_ADMIN_PASSWORD` | Mot de passe d’initialisation et d’administration de la base. |
| `POSTGRES_MIGRATION_PASSWORD` | Mot de passe du rôle qui crée et modifie le schéma. |
| `POSTGRES_APP_PASSWORD` | Mot de passe du rôle Laravel, limité aux opérations sur les données et aux séquences du schéma applicatif. |
| `TLS_CERT_FILE`, `TLS_KEY_FILE` | Chemins hôte vers la chaîne du certificat et sa clé privée pour l’option TLS. |

PostgreSQL initialise les rôles à la création du volume et utilise SCRAM-SHA-256. Pour faire tourner un mot de passe sur une base déjà initialisée, modifier le rôle côté PostgreSQL, aligner `.env` puis recréer les services concernés. Pour une base existante créée par une autre configuration, prévoir une sauvegarde et une reprise des rôles avant de lancer Compose.

## Activer HTTPS

Utiliser les deux fichiers Compose. Renseigner `APP_URL=https://<domaine>`, `NGINX_PORT` selon le port public et les chemins `TLS_CERT_FILE` et `TLS_KEY_FILE`. Fournir un certificat valide pour le nom de domaine. Sous Linux, donner au compte non privilégié de Nginx (UID 101) un accès en lecture à la clé via un groupe ou une ACL, en conservant des droits restrictifs. Déterminer `NGINX_BIND_IP` selon l’interface qui doit accepter le trafic.

```sh
docker compose -f compose.yaml -f compose.tls.yaml config --quiet
docker compose -f compose.yaml -f compose.tls.yaml up -d --build --wait
```

La variante active TLS 1.2/1.3, HSTS sur HTTPS et les cookies de session sécurisés. Le port public sert alors HTTPS. Après renouvellement, recréer le conteneur Nginx pour remonter les fichiers du nouveau certificat avec `docker compose -f compose.yaml -f compose.tls.yaml up -d --no-deps --force-recreate nginx`. Les procédures de déploiement, de sauvegarde et de restauration relèvent des prochains sprints.

## Contrôles et dépannage

- Nginx masque sa version, applique une CSP de même origine et limite les corps HTTP à 8 Mio. Adapter les limites PHP avec la taille des futures pièces jointes.
- Le proxy limite les POST d’authentification par IP à 30/minute, avec une rafale de 10. Laravel conserve sa limite de 5 tentatives/minute sur `/api/login`. Si un autre proxy est ajouté, configurer d’abord une liste de proxys de confiance pour préserver l’adresse du client.
- Consulter `docker compose logs --tail 100 migrate backend postgres nginx` si le démarrage bloque. Les journaux d’accès omettent les chaînes de requête. En cas de problème TLS, vérifier le certificat, le nom DNS et les droits de lecture de la clé.
- Pour diagnostiquer une erreur SQL, vérifier la santé de PostgreSQL et l’état de `migrate`. Pour un échec de build, vérifier que les deux fichiers de verrouillage sont présents.
- Le job `compose-check` vérifie la configuration, l’isolation réseau, les réponses HTTP et la persistance PostgreSQL. Tant que les sources manquent dans le checkout et sa branche cible, la CI utilise les révisions épinglées des PR #37 et #42. Elle reprend les sources du dépôt dès leur intégration.

Le socle Sprint 0 est suivi dans la [PR #43](https://github.com/SecureClinic-Team/SecureClinic/pull/43). Les résultats locaux et GitHub Actions figurent dans [les preuves techniques](../security/evidence/infra-sprint-0/README.md). Le [ticket #14](https://github.com/SecureClinic-Team/SecureClinic/issues/14) suit la confirmation de PostgreSQL par l’équipe.
