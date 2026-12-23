# SecureClinic

SecureClinic est un projet académique de gestion de rendez-vous, de dossiers patients et d’ordonnances. L’application associe une interface web pour les patients et le personnel, une application mobile pour les patients et une API commune. Le projet met en pratique une chaîne DevSecOps, de la revue du code à la livraison sur Azure.

[Ouvrir la préproduction](https://secureclinic.northcentralus.cloudapp.azure.com/) · [Contrat d’API](docs/api/contract.md) · [GitHub Actions](https://github.com/SecureClinic-Team/SecureClinic/actions)

## Fonctionnalités

| Rôle | Parcours principaux |
| --- | --- |
| Patient | Créer un compte, réserver un créneau, consulter ses dossiers et télécharger ses ordonnances. |
| Médecin | Consulter son agenda, suivre ses patients et ajouter des dossiers ou des ordonnances dans le cadre de la relation de soin. |
| Secrétariat | Consulter et gérer les rendez-vous du personnel. |
| Administration | Gérer les comptes, consulter les indicateurs de sécurité et le journal des accès médicaux. |

Le personnel configure l’authentification à deux facteurs (TOTP) à la première connexion. La préproduction sert aux démonstrations avec des données fictives.

## Architecture

```mermaid
flowchart LR
    Web["Navigateur"] --> N["Nginx · interface React et proxy API"]
    Mobile["Client patient · Expo"] -->|HTTPS| N
    N -->|FastCGI · réseau app| API["Laravel · PHP-FPM"]
    API -->|SQL · réseau db| DB[("PostgreSQL")]
    API --> Docs[("Volume privé des ordonnances")]
    N -->|Événements HTTP normalisés| Exporter["Exporteur Nginx"]
    Exporter -->|Collecte des métriques| Prom["Prometheus"]
    Prom --> AM["Alertmanager"]
    Grafana["Grafana"] -->|Requêtes de métriques| Prom
```

Docker Compose sépare les réseaux de l’application, de la base et de la supervision. PostgreSQL et Grafana restent privés en préproduction.

## Démarrer en local

Prérequis · Git, Docker et le plugin Docker Compose v2.

```sh
git clone https://github.com/SecureClinic-Team/SecureClinic.git
cd SecureClinic
cp .env.example .env
```

Dans `.env`, générez une clé Laravel et des mots de passe distincts pour PostgreSQL et Grafana. Le [guide Docker](docs/infra/README.md#démarrage) détaille la génération des valeurs, y compris sous PowerShell. Pour copier le fichier sous Windows, utilisez `Copy-Item .env.example .env`.

```sh
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps -a
```

Ouvrez [l’application locale](http://127.0.0.1:8080) et vérifiez [l’état de l’API](http://127.0.0.1:8080/api/health). Avec `APP_ENV=local`, les comptes de démonstration peuvent être créés par `docker compose exec backend php artisan db:seed`. Ils sont définis dans le [seeder local](backend/database/seeders/DatabaseSeeder.php).

```sh
docker compose down
```

Cette commande arrête la pile et conserve les volumes.

### Client mobile

Dans `mobile/`, copiez `.env.example` vers `.env`, puis renseignez `EXPO_PUBLIC_API_URL`. Utilisez l’origine HTTPS de préproduction ou l’adresse d’une pile locale accessible par l’appareil. La valeur `10.0.2.2` de l’exemple correspond à l’émulateur Android.

```sh
cd mobile
npm ci
npm start
```

## Tests et sécurité

| Périmètre | Commandes |
| --- | --- |
| Backend · `backend/` | `composer install`, puis `php artisan test` |
| Web · `frontend/` | `npm ci`, puis `npm run lint`, `npm test` et `npm run build` |
| Mobile · `mobile/` | `npm ci`, puis `npm run lint`, `npm test` et `npm run typecheck` |
| Exporteur Nginx · racine | `node --test monitoring/nginx-exporter/server.test.js` |

- **Accès et données** · contrôles par rôle et par ressource, MFA du personnel, journalisation des accès, dossiers et PDF chiffrés.
- **Contrôles automatisés** · Gitleaks, Larastan, SonarQube, audits de dépendances, Trivy, Hadolint et OWASP ZAP.
- **Livraison** · la répétition P10 attend les contrôles du même commit et valide le démarrage, le web et l’API en HTTPS ainsi que les migrations. Le workflow Azure publie ensuite les images dans un registre privé et la VM les récupère par empreinte. Terraform décrit l’infrastructure et GitHub se connecte à Azure via OIDC.

## Documentation

| Sujet | Référence |
| --- | --- |
| Environnement local | [Docker, configuration et TLS](docs/infra/README.md) |
| API et autorisations | [Contrat d’API](docs/api/contract.md), [rôles](docs/systeme-roles.md), [MFA](docs/MFA-TOTP.md) |
| Sécurité | [Modèle de menaces STRIDE](docs/security/P07.md), [matrice OWASP](docs/security/owasp-matrix.md), [journal d’audit](docs/journal-audit.md) |
| CI/CD et Azure | [Guide CI](docs/ci/README.md), [Terraform Azure](infra/terraform/azure/README.md), [livraison staging](infra/terraform/azure/DELIVERY.md) |
| Supervision | [Prometheus, Grafana et Alertmanager](monitoring/README.md) |

Toute contribution à `main` passe par une pull request, une revue et les contrôles requis. Voir [la protection de la branche](docs/ci/main-protection.md).

## Équipe

- **Noura Lamzara** · authentification, MFA et audit.
- **Bachir Kassimoune** · API clinique et analyses de sécurité.
- **Mohammed Handache** · interface web et intégration continue.
- **Imane Irafan** · application mobile, supervision et collaboration.
- **Mouad Modnibi** · infrastructure, modélisation des menaces et livraison Azure.

## Licence

Projet académique. Tous droits réservés.
