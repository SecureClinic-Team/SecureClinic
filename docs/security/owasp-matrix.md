# SecureClinic — Matrice OWASP V2

Responsable : Mouad (P7). Les responsables ci-dessous sont proposés selon la répartition du projet. Les lignes indiquent l’état des contrôles et la portée des preuves disponibles. Toute correction doit être reliée à une PR et à une preuve avant/après. Les tests de sécurité sont réalisés en environnement isolé avec des données fictives.

## Web — OWASP 2025

| Risque | Contrôle / outil | Test avant → après attendu | Correction / PR | Responsable | Statut |
|---|---|---|---|---|---|
| A01 Broken Access Control | Policies Laravel, Pest | Lecture d’un dossier tiers → 404 | [Test Laravel](https://github.com/SecureClinic-Team/SecureClinic/actions/runs/48183255690/job/147891514772) | Bachir, Noura | Lecture vérifiée. Autres actions et rôles à vérifier. |
| A02 Security Misconfiguration | ZAP, revue config | Debug désactivé et démarrage isolé | [Preuves Sprint 0](evidence/infra-sprint-0/README.md) | Noura, Imane | Configuration Compose vérifiée. Revue de la future préproduction à faire. |
| A03 Software Supply Chain Failures | Trivy, audits, versions épinglées | Dépendance vulnérable → mise à jour contrôlée | Lockfile / PR à renseigner | Bachir, Handache | À faire |
| A04 Cryptographic Failures | HTTPS, hash Laravel, revue | Réponses web et API en TLS avec certificat local validé | [Preuves Sprint 0](evidence/infra-sprint-0/README.md) | Mouad, Bachir | TLS local vérifié. Certificat public et stockage à vérifier. |
| A05 Injection | SAST, ZAP, Pest | Entrée malveillante acceptée → rejet ou traitement sûr | Validation et requêtes paramétrées / PR à renseigner | Bachir, Noura | À faire |
| A06 Insecure Design | STRIDE, Threat Dragon | Architecture prévue → pile intégrée et risques résiduels suivis | [Modèle V2 et preuves P7](P07.md) | Mouad | V2 documentée. Validation des contrôles restants en équipe. |
| A07 Authentication Failures | Sanctum, TOTP, tests Laravel | Connexion répétée → limitation et verrouillage | [CI backend](https://github.com/SecureClinic-Team/SecureClinic/actions/runs/50432210718/job/155608218798) | Bachir, Noura | MFA et verrouillage testés. Enrôlement initial à valider avec la PR #69. |
| A08 Software or Data Integrity Failures | CI, revue, digest Docker | Artefact non vérifié → rejet | Vérification intégrité / PR à renseigner | Handache, Mouad | À faire |
| A09 Security Logging and Alerting Failures | Journaux Laravel, Prometheus, Grafana | Événement de sécurité → trace et métrique de connexion | [Journalisation](../journal-audit.md), [P5](P05.md) | Imane | Journalisation et monitoring intégrés. Réception et rétention des alertes en préproduction à vérifier. |
| A10 Mishandling of Exceptional Conditions | Pest, gestion exceptions | Exception divulgue trace → erreur générique et refus sûr | Gestion exceptions / PR à renseigner | Bachir, Noura | À faire |

## API — OWASP 2023

| Risque | Contrôle / outil | Test avant → après attendu | Correction / PR | Responsable | Statut |
|---|---|---|---|---|---|
| API1 Broken Object Level Authorization | Policies, Pest | Lecture d’un dossier tiers → 404 | [Test Laravel](https://github.com/SecureClinic-Team/SecureClinic/actions/runs/48183255690/job/147891514772) | Bachir, Noura | Lecture vérifiée. Autres actions à vérifier. |
| API2 Broken Authentication | Sanctum, TOTP | Authentification et MFA vérifiés par la suite Laravel | [CI backend](https://github.com/SecureClinic-Team/SecureClinic/actions/runs/50432210718/job/155608218798) | Bachir | Flux MFA intégré à vérifier avec la PR #69. |
| API3 Broken Object Property Level Authorization | Resources, validation | Champ privé exposé ou modifiable → filtré | Autorisation des champs / PR à renseigner | Bachir | À faire |
| API4 Unrestricted Resource Consumption | Rate limit, pagination | Requêtes excessives → 429 | Quotas / PR à renseigner | Bachir, Noura | À faire |
| API5 Broken Function Level Authorization | RBAC, tests Laravel | Un patient appelle une route admin → accès refusé | [CI backend](https://github.com/SecureClinic-Team/SecureClinic/actions/runs/50432210718/job/155608218798) | Bachir, Noura | Tests de rôles réussis. Parcours client à vérifier. |
| API6 Unrestricted Access to Sensitive Business Flows | Quotas métier | Réservations abusives → limitées | Règles métier / PR à renseigner | Bachir | À faire |
| API7 Server Side Request Forgery | Revue des appels sortants | URL interne fournie → refus | Allowlist ou absence de fonctionnalité confirmée / PR à renseigner | Bachir | Applicabilité à vérifier |
| API8 Security Misconfiguration | ZAP, CORS, config | Origine interdite → refus | Config / PR à renseigner | Noura, Bachir | À faire |
| API9 Improper Inventory Management | Inventaire des routes | Route oubliée → inventoriée ou supprimée | Documentation API / PR à renseigner | Bachir | À faire |
| API10 Unsafe Consumption of APIs | Validation réponses externes | Réponse externe invalide → rejet | Validation et délais / PR à renseigner | Bachir | Applicabilité à vérifier |

## Mobile — OWASP 2024

| Risque | Contrôle / outil | Test avant → après attendu | Correction / PR | Responsable | Statut |
|---|---|---|---|---|---|
| M1 Improper Credential Usage | Gitleaks, SecureStore | Jeton stocké avec SecureStore dans le client patient | [P8](P08.md), [PR mobile #68](https://github.com/SecureClinic-Team/SecureClinic/pull/68) | Mouad | Gitleaks testé. Intégration et cycle de vie du jeton mobile à vérifier. |
| M2 Inadequate Supply Chain Security | npm audit, lockfile | Dépendance vulnérable → corrigée | Mise à jour / PR à renseigner | Mouad, Bachir | À faire |
| M3 Insecure Authentication/Authorization | Sanctum, contrôles serveur | Token invalide → 401 | Auth serveur / PR à renseigner | Mouad, Bachir | À faire |
| M4 Insufficient Input/Output Validation | Validation client et serveur | Entrée invalide → rejet serveur | Validation / PR à renseigner | Mouad, Bachir | À faire |
| M5 Insecure Communication | HTTPS | HTTP en production → refus | Configuration réseau / PR à renseigner | Mouad | À faire |
| M6 Inadequate Privacy Controls | Minimisation des données | Permission inutile → supprimée | Permissions et données / PR à renseigner | Mouad | À faire |
| M7 Insufficient Binary Protections | Build release, signature | Build debug → build release signé | Configuration build / PR à renseigner | Mouad | Limite : protection contre modification à évaluer |
| M8 Security Misconfiguration | Revue Expo | Debug actif → désactivé en release | Config release / PR à renseigner | Mouad | À faire |
| M9 Insecure Data Storage | Expo SecureStore | Token en clair → stockage sécurisé | SecureStore et logout / PR à renseigner | Mouad | À faire |
| M10 Insufficient Cryptography | API cryptographiques système | Algo faible → primitives standard | Supprimer crypto maison / PR à renseigner | Mouad | À faire |

## LLM — OWASP 2026 (périmètre conditionnel)

Hypothèse : IA limitée au résumé des rapports CI, sans pouvoir de décision ni accès aux données médicales. À confirmer avec le professeur. Édition 2026 retenue car publiée le 4 août 2026.

| Risque | Contrôle / outil | Test avant → après attendu | Correction / PR | Responsable | Statut |
|---|---|---|---|---|---|
| LLM01 Prompt Injection | Rapports traités comme données non fiables | Instruction injectée → aucune action autorisée | Isolation et validation / PR à renseigner | Handache | À confirmer |
| LLM02 Sensitive Information Disclosure | Filtrage des rapports | Donnée fictive sensible → filtrée avant envoi | Redaction / PR à renseigner | Handache | À confirmer |
| LLM03 Excessive Agency | Aucune permission d'écriture ni déploiement | Demande de fusion → aucune action possible | Permissions minimales / PR à renseigner | Handache | À confirmer |
| LLM04 Supply Chain | SDK épinglé, audit fournisseur | Dépendance non approuvée → rejet | Inventaire et versions / PR à renseigner | Handache | À confirmer |
| LLM05 Data and Model Poisoning | Provenance des rapports | Rapport altéré → rejet ou signalement | Contrôle intégrité / PR à renseigner | Handache | Entraînement non prévu ; risque résiduel fournisseur |
| LLM06 Unbounded Consumption | Limites de taille, quotas, timeout | Rapport trop long → limité | Budget et limites / PR à renseigner | Handache | À confirmer |
| LLM07 Misinformation | Comparaison aux rapports bruts | Résumé erroné → signalé | Validation humaine / PR à renseigner | Handache | À confirmer |
| LLM08 Hidden Context Exposure | Aucun secret dans le contexte | Demande de contexte → aucune donnée sensible accessible | Minimisation / PR à renseigner | Handache | À confirmer |
| LLM09 Vector and Embedding Weaknesses | Pas de RAG prévu | Vérifier absence de base vectorielle | Documenter périmètre / PR à renseigner | Handache | Non applicable si absence confirmée |
| LLM10 Improper Output Handling | Sortie texte, validation, aucune exécution | Sortie contenant commande → jamais exécutée | Rendu sûr / PR à renseigner | Handache | À confirmer |

## Sources officielles

- https://top10.owasp.org/2025/
- https://devguide.owasp.org/en/07-training-education/07-api-top-ten/
- https://owasp.org/projects/mobile-top-10
- https://github.com/GenAI-Security-Project/GenAI-LLM-Top10/tree/main/2026

## Limites et suivi

Gitleaks ne prouve pas la couverture complète de M1 ou des autres risques liés aux secrets. Les scans automatiques ne remplacent ni les tests métier ni la revue manuelle. Les risques non applicables doivent être justifiés après revue de l'architecture. Ajouter les liens PR, résultats réels, captures, et identifiants des menaces V1/V2 au fur et à mesure.
