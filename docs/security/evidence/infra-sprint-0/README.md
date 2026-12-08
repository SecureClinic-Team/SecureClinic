# Sprint 0 — Résultats de vérification

## Références de départ

Audit réalisé le 8 décembre 2026. La branche distante `main` pointait sur `847985c`. Elle contenait le modèle Threat Dragon V1, le hook local Gitleaks et les jobs CI habituels. Les répertoires d’application de cette révision contenaient des fichiers de maintien de répertoire. Le backend de la [PR #37](https://github.com/SecureClinic-Team/SecureClinic/pull/37), révision `36b01e0`, déclare PostgreSQL et la route `/api/health`. Le frontend de la [PR #42](https://github.com/SecureClinic-Team/SecureClinic/pull/42) a été vérifié à la révision `261438e`. Les deux PR étaient ouvertes lors de l’audit.

## Objectif et corrections

| Objectif | Choix et configuration | Intégration et preuve |
| --- | --- | --- |
| Isoler la base | Réseau interne `db`, volume nommé, authentification SCRAM et rôles séparés pour Laravel et les migrations. | Le rendu Compose montre un réseau `db` interne et aucun port publié pour PostgreSQL ou PHP-FPM. Le job `compose-check` contrôle la topologie et la persistance des migrations après redémarrage lorsque les deux applications sont présentes. |
| Réduire l’exposition HTTP | Nginx comme seul point d’entrée, image non privilégiée, contrôle du corps, en-têtes, limitation des POST d’authentification et variante TLS. Laravel utilise `APP_DEBUG=false`. | Le rendu des variantes HTTP et TLS réussit. Le job `compose-check` prévoit de vérifier la réponse API et les en-têtes. La réponse TLS effective et la limitation d’authentification restent à mesurer. |
| Écarter les secrets des sources | Fichier `.env.example` vide pour les secrets, fichiers sensibles ignorés, contextes de build limités. | `git check-ignore` confirme l’exclusion de `.env`, `backend/.env`, `frontend/.env.local` et `secrets/privkey.pem`. Le hook Gitleaks a validé les commits de code. |
| Maintenir les contrôles d’intégration | Règle active avec approbation et jobs exigés, plus validation Compose dédiée. | Le statut de `dast-zap` correspond à un scan ignoré sur [le run observé](https://github.com/SecureClinic-Team/SecureClinic/actions/runs/47642969205/job/146061330640). Voir [la procédure](../../../ci/main-protection.md) pour activer les checks supplémentaires après vérification. |

## Commandes et mesures observées

| Commande | Résultat |
| --- | --- |
| `docker compose config --quiet` | Réussie avec Compose v5.3.1. |
| `docker compose -f compose.yaml -f compose.tls.yaml config --quiet` | Réussie avec des chemins de certificat de validation. |
| `docker compose config --format json` | Nginx publie le port 8080 en bouclage. Laravel et PostgreSQL n’ont aucun port publié. `app` et `db` sont internes. |
| `npm ci --no-audit --no-fund` | Réussie dans une copie temporaire du frontend. npm rapporte 41 s. |
| `npm run lint` et `npm test` | Réussies. Vitest rapporte 3 tests en 4,18 s. |
| `npm run build` | Réussie. Vite rapporte 390 ms pour la génération du bundle. |
| `php -l backend/docker/healthcheck.php` | Réussie avec PHP 8.3.37. |
| `composer validate --no-check-publish` | Configuration du backend valide. |
| `sh -n infra/postgres/01-roles.sh` et lecture YAML du workflow | Réussies. |
| `docker compose up -d --build --wait` | Le moteur Linux a démarré après mise de côté des anciens dossiers de sockets. L’image PostgreSQL a été construite. Docker Desktop a ensuite quitté pendant le build global, avant le démarrage des services. |

## Limites

Le démarrage des conteneurs, les requêtes FastCGI, la connexion PostgreSQL depuis Laravel, les migrations et la persistance sur volume Docker restent à vérifier sur un moteur Linux fonctionnel. Les tailles des images, le temps de build complet et le temps de démarrage Docker, les durées CI/CD, la latence et la consommation de ressources sont en attente. Les mesures npm, Vitest et Vite ci-dessus proviennent de l’exécution native et ne mesurent pas les conteneurs.

Branche de travail `infra/docker-compose`. Référence de la PR et durée totale de réalisation à renseigner à partir de la livraison effective.
