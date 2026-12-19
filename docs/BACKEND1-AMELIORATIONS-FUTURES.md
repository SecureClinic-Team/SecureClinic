# Backend 1 - Améliorations futures

Liste des améliorations potentielles pour le Backend 1 (hors scope initial mais intéressantes pour l'avenir).

## 🔐 Sécurité

### Priorité Haute

- [ ] **Chiffrement du secret MFA en base de données**
  - Utiliser Laravel encryption pour `mfa_secret`
  - Clé de chiffrement séparée de `APP_KEY`
  - Documentation : https://laravel.com/docs/12.x/encryption

- [ ] **Codes de récupération MFA**
  - Générer 8-10 codes de backup lors de l'activation MFA
  - Hachage des codes (comme des mots de passe)
  - Usage unique, invalidation après utilisation
  - Endpoint : `POST /api/mfa/generate-recovery-codes`

- [ ] **Rate limiting avancé**
  - Rate limiting par IP ET par email
  - Blacklist temporaire des IPs suspectes
  - Whitelist pour IPs de confiance
  - Alertes admin en temps réel

- [ ] **Politique de mot de passe avancée**
  - Expiration des mots de passe (90 jours pour le personnel)
  - Historique des mots de passe (ne pas réutiliser les 5 derniers)
  - Force de changement au premier login
  - Vérification de similarité avec nom/email

### Priorité Moyenne

- [ ] **Sessions concurrentes**
  - Limiter le nombre de sessions actives par utilisateur
  - Afficher les sessions actives (`GET /api/sessions`)
  - Révoquer une session spécifique (`DELETE /api/sessions/{id}`)
  - Révoquer toutes les sessions sauf la courante

- [ ] **Logging avancé**
  - Alertes Slack/Email pour événements critiques
  - Export des logs d'audit (CSV, JSON)
  - Dashboard de visualisation (Grafana)
  - Statistiques temps réel (nombre de connexions, échecs, etc.)

- [ ] **IP Whitelisting pour admin**
  - Liste d'IPs autorisées pour l'accès admin
  - Configuration via `.env`
  - Logs spécifiques pour tentatives hors whitelist

- [ ] **Fingerprinting du navigateur**
  - Détecter les changements de device/navigateur
  - Alerte utilisateur par email
  - MFA requis si device inconnu

### Priorité Basse

- [ ] **Passkeys / WebAuthn**
  - Support des clés matérielles (YubiKey, etc.)
  - Alternative ou complément au TOTP
  - Standard FIDO2

- [ ] **Audit log immuable**
  - Blockchain ou hash chain pour garantir l'intégrité
  - Signature numérique des logs
  - Détection de tampering

## 📊 Performance

### Priorité Haute

- [ ] **Cache des utilisateurs**
  - Redis pour cache des sessions
  - Cache des permissions/rôles
  - Invalidation intelligente

- [ ] **Pagination optimisée**
  - Cursor-based pagination pour grandes tables
  - Index supplémentaires sur audit_logs

### Priorité Moyenne

- [ ] **Queue pour les tâches lourdes**
  - Envoi d'emails en background
  - Génération de rapports
  - Export de données

- [ ] **API versioning**
  - `/api/v1/...`, `/api/v2/...`
  - Dépréciation progressive
  - Documentation par version

## 🔧 Fonctionnalités

### Priorité Haute

- [ ] **Changement de mot de passe**
  - Endpoint : `POST /api/user/change-password`
  - Vérification de l'ancien mot de passe
  - Invalidation de tous les tokens après changement

- [ ] **Mot de passe oublié**
  - Endpoint : `POST /api/password/forgot`
  - Email avec token temporaire (15 min)
  - Endpoint : `POST /api/password/reset`
  - Rate limiting strict (3 tentatives/heure)

- [ ] **Vérification email**
  - Email avec lien de confirmation
  - `email_verified_at` obligatoire pour certaines actions
  - Renvoi du lien de vérification

### Priorité Moyenne

- [ ] **Préférences utilisateur**
  - Langue de l'interface
  - Timezone
  - Notifications activées/désactivées

- [ ] **Notifications système**
  - Email lors de connexion depuis nouveau device
  - Email lors de changement de mot de passe
  - Email lors de modification de profil

- [ ] **API de statistiques pour admin**
  - `GET /api/admin/stats/users` (nombre par rôle)
  - `GET /api/admin/stats/logins` (connexions par jour)
  - `GET /api/admin/stats/security` (échecs, verrouillages)

- [ ] **Recherche et filtres admin**
  - Recherche utilisateurs par nom/email/rôle
  - Filtres : actifs, verrouillés, MFA activé/désactivé
  - Tri personnalisé

### Priorité Basse

- [ ] **Import/Export utilisateurs**
  - Import CSV d'utilisateurs (validation stricte)
  - Export CSV pour backup
  - Format standardisé

- [ ] **Rôles personnalisés**
  - Au-delà des 4 rôles de base
  - Permissions granulaires
  - Attribution dynamique

## 🧪 Tests et Qualité

### Priorité Haute

- [ ] **Tests de charge**
  - K6 ou Locust
  - Simuler 1000 utilisateurs concurrents
  - Identifier les bottlenecks

- [ ] **Coverage > 90%**
  - Augmenter la couverture de tests
  - Tests de mutation (Infection PHP)

### Priorité Moyenne

- [ ] **Tests E2E**
  - Cypress ou Playwright
  - Scénarios complets (inscription → connexion → MFA)

- [ ] **CI/CD Pipeline complet**
  - Deploy automatique après tests verts
  - Environnements staging/production
  - Rollback automatique si erreurs

## 📱 Mobile & Frontend

### Priorité Haute

- [ ] **Refresh tokens**
  - Tokens courte durée (15 min)
  - Refresh tokens longue durée (30 jours)
  - Rotation automatique

- [ ] **Biométrie mobile**
  - Touch ID / Face ID
  - Stockage sécurisé du token (Keychain iOS, Keystore Android)

### Priorité Moyenne

- [ ] **Push notifications**
  - FCM (Firebase Cloud Messaging)
  - Notifications de sécurité
  - Notifications métier

## 🌍 Internationalisation

### Priorité Moyenne

- [ ] **Multi-langue**
  - Support FR, EN, AR
  - Messages d'erreur traduits
  - Documentation multilingue

## 📜 Conformité & Réglementaire

### Priorité Haute

- [ ] **Politique de rétention automatique**
  - Commande artisan : `php artisan audit:clean`
  - Nettoyage automatique via CRON
  - Conservation selon sévérité (info: 90j, warning: 1an, critical: 3ans)

- [ ] **Export RGPD**
  - `GET /api/user/data-export`
  - Toutes les données utilisateur en JSON
  - Droit à l'oubli (suppression complète)

### Priorité Moyenne

- [ ] **Consentement cookies**
  - API de gestion des consentements
  - Tracking uniquement avec consentement

- [ ] **Journalisation des accès HIPAA**
  - Logs spécifiques pour conformité HIPAA
  - Accès aux dossiers patients tracés
  - Rapports d'audit automatiques

## 🛠️ DevOps & Monitoring

### Priorité Haute

- [ ] **Health checks avancés**
  - Vérification base de données
  - Vérification Redis
  - Vérification disk space
  - Endpoint : `GET /api/health/detailed`

- [ ] **Métriques Prometheus**
  - Nombre de requêtes
  - Temps de réponse
  - Taux d'erreurs
  - Dashboard Grafana

### Priorité Moyenne

- [ ] **Logs centralisés**
  - ELK Stack (Elasticsearch, Logstash, Kibana)
  - Ou Loki + Grafana
  - Alertes automatiques

- [ ] **Tracing distribué**
  - OpenTelemetry
  - Jaeger ou Zipkin
  - Suivi des requêtes cross-services

## 📚 Documentation

### Priorité Moyenne

- [ ] **OpenAPI / Swagger**
  - Spécification complète de l'API
  - Interface Swagger UI
  - Génération automatique depuis le code

- [ ] **Exemples Postman/Insomnia**
  - Collection complète
  - Variables d'environnement
  - Tests automatisés

## 🎯 Priorités recommandées

### Sprint +1 (après Backend 1)

1. Changement de mot de passe
2. Mot de passe oublié
3. Codes de récupération MFA
4. Politique de rétention audit logs

### Sprint +2

1. Chiffrement secret MFA
2. Sessions concurrentes
3. Health checks avancés
4. Rate limiting avancé

### Sprint +3

1. Refresh tokens
2. Export RGPD
3. Notifications système
4. Statistiques admin

---

## 💡 Notes

Ces améliorations sont **hors du scope initial** mais peuvent être intéressantes selon :

- Les besoins métier
- Les contraintes réglementaires
- Le budget et les ressources
- Le feedback utilisateurs

Le Backend 1 actuel est **complet et production-ready** pour le scope défini. Ces améliorations sont des **bonus** pour aller plus loin.

---

**Dernière mise à jour : 15 décembre 2026**
