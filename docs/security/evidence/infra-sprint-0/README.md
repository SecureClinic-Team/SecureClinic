# Sprint 0 — Résultats de vérification

## Références de départ

Audit réalisé le 8 décembre 2026. La branche distante `main` pointait sur `847985c`. Elle contenait le modèle Threat Dragon V1, le hook local Gitleaks et les jobs CI habituels. Les répertoires d’application de cette révision contenaient des fichiers de maintien de répertoire. Le backend de la [PR #37](https://github.com/SecureClinic-Team/SecureClinic/pull/37), révision `36b01e0`, déclare PostgreSQL et la route `/api/health`. Le frontend de la [PR #42](https://github.com/SecureClinic-Team/SecureClinic/pull/42) a été vérifié à la révision `261438e`. Les deux PR étaient ouvertes lors de l’audit.

## Objectif et corrections

| Objectif | Choix et configuration | Intégration et preuve |
| --- | --- | --- |
| Isoler la base | Réseau interne `db`, volume nommé, authentification SCRAM et rôles séparés pour Laravel et les migrations. | Le rendu Compose et `docker inspect` montrent que PostgreSQL et PHP-FPM ont zéro port publié. Après redémarrage, Laravel a retrouvé les cinq migrations sur le volume. Le job `compose-check` reproduit ces contrôles lorsque les deux applications sont présentes. |
| Réduire l’exposition HTTP | Nginx comme seul point d’entrée, image non privilégiée, contrôle du corps, en-têtes, limitation des POST d’authentification et variante TLS. Laravel utilise `APP_DEBUG=false`. | Le rendu des variantes HTTP et TLS réussit. Le job `compose-check` prévoit de vérifier la réponse API et les en-têtes. Le frontend et l’API ont répondu en HTTPS avec un certificat local de test. L’API a renvoyé 401 sur une route protégée appelée sans jeton. Nginx a chargé la limite de 30 requêtes/minute pour les POST d’authentification et la limite de corps de 8 Mio. |
| Écarter les secrets des sources | Fichier `.env.example` vide pour les secrets, fichiers sensibles ignorés, contextes de build limités. | `git check-ignore` confirme l’exclusion de `.env`, `backend/.env`, `frontend/.env.local` et `secrets/privkey.pem`. Le hook Gitleaks a validé les commits de code. |
| Maintenir les contrôles d’intégration | Règle active avec approbation et jobs exigés, plus validation Compose dédiée. | Le statut de `dast-zap` correspond à un scan ignoré sur [le run observé](https://github.com/SecureClinic-Team/SecureClinic/actions/runs/47642969205/job/146061330640). Voir [la procédure](../../../ci/main-protection.md) pour activer les checks supplémentaires après vérification. |

## Commandes et mesures observées

| Commande | Résultat |
| --- | --- |
| `docker compose config --quiet` | Réussie avec Compose v5.3.1. |
| `docker compose -f compose.yaml -f compose.tls.yaml config --quiet` | Réussie avec des chemins de certificat de validation. |
| `docker compose config --format json` | Nginx publie le port 8080 en bouclage. Laravel et PostgreSQL n’ont aucun port publié. `app` et `db` sont internes. |
| `npm ci --no-audit --no-fund` | Réussie dans une copie temporaire du frontend. npm rapporte 41 s. |
| `npm run lint` et `npm test` | Réussies. Vitest rapporte 3 tests en 4,18 s, puis 3 tests réussis en 7,09 s au nouvel essai. |
| `npm run build` | Réussie. Vite rapporte 390 ms pour la génération du bundle. |
| `php -l backend/docker/healthcheck.php` | Réussie avec PHP 8.3.37. |
| `composer validate --no-check-publish` | Configuration du backend valide. |
| `php artisan test` | 12 tests réussis, 35 assertions en 1,87 s sur PHP 8.3.37 et SQLite en mémoire. |
| `php vendor/bin/phpstan analyse --no-progress --memory-limit=512M` | Larastan termine sans erreur sur la copie de la PR #37. |
| `nginx -t` | Réussie en HTTP et TLS dans l’image Docker Nginx, avec réseau désactivé et système de fichiers en lecture seule. |
| `curl --cacert … https://127.0.0.1:18444/login` | Réponse HTTPS 200 avec la SPA, le certificat local de test, la CSP et l’en-tête HSTS. |
| PostgreSQL, lecture de `pg_roles` et `has_schema_privilege` | Un conteneur PostgreSQL isolé a démarré. Les deux rôles sont sans privilège administrateur. Le droit `CREATE` sur le schéma est accordé au rôle de migration uniquement. |
| `docker image inspect` | Nginx et React, 26 156 518 octets. Laravel, 45 420 115 octets. PostgreSQL, 116 905 521 octets. |
| `sh -n infra/postgres/01-roles.sh` et lecture YAML du workflow | Réussies. |
| `docker compose build` | Les trois images ont été construites au nouvel essai avec un cache partiel. Durée de 1 215,66 s, incluant les téléchargements et la compilation PHP. |
| `docker compose up -d --no-build --wait` | Démarrage réussi en 30,45 s. Les migrations sortent avec le code 0. PostgreSQL, PHP-FPM et Nginx passent leurs contrôles de santé. |
| Vérifications HTTP sur la pile | Accueil et fallback SPA corrects, ressource absente en 404, API protégée en 401 sans jeton. `GET /api/health` répond en 0,279 s sur une mesure locale. |
| `docker compose restart postgres` puis `php artisan migrate:status` | Laravel retrouve les cinq migrations après redémarrage. Les UID observés sont 101 pour Nginx, 82 pour PHP-FPM et 70 pour PostgreSQL. Seul Nginx publie un port, sur `127.0.0.1:18080` dans cet essai. |
| `curl --cacert … https://127.0.0.1:18443/api/health` | L’API répond en HTTPS avec HSTS et un certificat local dont la vérification réussit. |
| `docker stats --no-stream` | Échantillon au repos après le contrôle HTTPS. PHP-FPM, 27,4 Mio et 0,01 % de CPU. Nginx, 10,66 Mio et 0,00 %. PostgreSQL, 21,32 Mio et 0,06 %. |

## Limites

Docker Desktop a quitté pendant le premier build. Le test complet a été repris après redémarrage du moteur et mise de côté des anciens dossiers de sockets. Les résultats d’intégration proviennent d’une copie locale avec les deux branches applicatives. Le passage de la CI GitHub du Sprint 0, les durées de déploiement et l’évaluation de la limitation sous charge restent en attente. Les mesures npm, Vitest et Vite du tableau proviennent de l’exécution native.

Branche de travail `infra/docker-compose`. Référence de la PR et durée totale de réalisation à renseigner à partir de la livraison effective.
