# Documentation SecureClinic

Bienvenue dans la documentation complète de SecureClinic.

## 📚 Index de la documentation

### 🎯 Pour commencer

1. **[GUIDE-DEMARRAGE-BACKEND1.md](GUIDE-DEMARRAGE-BACKEND1.md)** ⭐ **START HERE**
   - Guide pratique pour installer et démarrer le Backend 1
   - Configuration de l'environnement
   - Exemples d'utilisation de l'API
   - Dépannage

2. **[BACKEND1-SYNTHESE.md](BACKEND1-SYNTHESE.md)** 📊
   - Vue d'ensemble complète du Backend 1
   - Résumé des 8 tâches accomplies
   - Statistiques et métriques
   - Checklist de validation

### 🔒 Sécurité

3. **[P2-DAST-ZAP.md](P2-DAST-ZAP.md)**
   - Configuration OWASP ZAP pour tests DAST
   - Règles de sécurité personnalisées
   - Exécution des scans
   - Interprétation des résultats

4. **[P3-tests-securite.md](P3-tests-securite.md)**
   - Tests de sécurité automatisés
   - Configuration Argon2id
   - Couverture des vulnérabilités OWASP
   - Larastan et SonarQube

5. **[systeme-roles.md](systeme-roles.md)**
   - Système de rôles et autorisation
   - 4 rôles : patient, doctor, secretary, admin
   - Permissions par rôle
   - Flux d'autorisation

### 🔐 Authentification

6. **[API-inscription.md](API-inscription.md)**
   - Documentation complète de l'API d'inscription
   - Validation stricte
   - Rôle imposé par le serveur
   - Exemples d'utilisation

7. **[MFA-TOTP.md](MFA-TOTP.md)**
   - Authentification à deux facteurs (MFA)
   - TOTP selon RFC 6238
   - Compatible Google Authenticator, Authy
   - MFA obligatoire pour le personnel
   - Flux complet avec QR code

### 📝 Audit et Administration

8. **[journal-audit.md](journal-audit.md)**
   - Journal d'audit complet
   - 17 types d'événements tracés
   - Contexte : IP, User-Agent, URL
   - Sanitization des valeurs sensibles
   - Consultation et analyses

9. **[BACKEND1-AMELIORATIONS-FUTURES.md](BACKEND1-AMELIORATIONS-FUTURES.md)**
   - Améliorations potentielles hors scope
   - Priorisées par importance
   - Ideas pour sprints futurs

---

## 🗂️ Structure de la documentation

```
docs/
├── README.md                               # Ce fichier (index)
├── GUIDE-DEMARRAGE-BACKEND1.md            # Guide de démarrage ⭐
├── BACKEND1-SYNTHESE.md                   # Synthèse complète
├── P2-DAST-ZAP.md                         # Tests DAST avec ZAP
├── P3-tests-securite.md                   # Tests de sécurité
├── systeme-roles.md                       # Système de rôles
├── API-inscription.md                     # API d'inscription
├── MFA-TOTP.md                            # Authentification MFA
├── journal-audit.md                       # Journal d'audit
└── BACKEND1-AMELIORATIONS-FUTURES.md      # Roadmap future
```

---

## 🚀 Quick Start

### Pour les développeurs

```bash
# 1. Cloner le projet
git clone <repo-url>
cd SecureClinic/backend

# 2. Exécuter le script de setup (Windows)
.\setup-dev.ps1

# ou (Linux/Mac)
bash setup-dev.sh

# 3. Lancer le serveur
php artisan serve

# 4. Tester l'API
curl http://localhost:8000/api/health
```

### Pour les testeurs

```bash
# Exécuter tous les tests
php artisan test

# Tests avec coverage
php artisan test --coverage

# Analyse statique
composer analyse
```

### Pour les admins

```bash
# Consulter les logs d'audit
php artisan tinker
>>> \App\Models\AuditLog::latest()->limit(10)->get();

# Statistiques de sécurité
>>> \App\Models\AuditLog::where('severity', 'critical')->count();
>>> \App\Models\AuditLog::where('status', 'failed')->count();
```

---

## 📡 API Endpoints

### Authentification

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/register` | Inscription patient |
| POST | `/api/login` | Connexion (+ MFA si activé) |
| GET | `/api/user` | Profil utilisateur |

### MFA

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/mfa/status` | Statut MFA |
| POST | `/api/mfa/setup` | Configuration (secret + QR) |
| POST | `/api/mfa/enable` | Activation |
| POST | `/api/mfa/disable` | Désactivation |

### Administration (rôle admin requis)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/admin/users` | Liste utilisateurs |
| POST | `/api/admin/users` | Créer utilisateur |
| GET | `/api/admin/users/{id}` | Détails |
| PATCH | `/api/admin/users/{id}` | Modifier |
| DELETE | `/api/admin/users/{id}` | Supprimer |
| POST | `/api/admin/users/{id}/unlock` | Déverrouiller |
| POST | `/api/admin/users/{id}/force-mfa` | Forcer MFA |
| POST | `/api/admin/users/{id}/reset-password` | Reset password |

Voir [GUIDE-DEMARRAGE-BACKEND1.md](GUIDE-DEMARRAGE-BACKEND1.md) pour des exemples complets.

---

## 🔐 Exigences de sécurité respectées

### OWASP API Security Top 10

| Vulnérabilité | Protection | Documentation |
|---------------|------------|---------------|
| **API2** - Broken Authentication | Rate limiting, MFA, verrouillage, Argon2id | [P3-tests-securite.md](P3-tests-securite.md) |
| **API4** - Unrestricted Resource | Throttling 3/min, 5/min | [P3-tests-securite.md](P3-tests-securite.md) |
| **API5** - Broken Function Auth | Middleware admin-only, rôles | [systeme-roles.md](systeme-roles.md) |

### Conformité RGPD

- ✅ Journalisation des accès ([journal-audit.md](journal-audit.md))
- ✅ Droit d'accès (utilisateur peut consulter son profil)
- ✅ Sécurité des données (Argon2id, MFA)
- ⏳ Droit à l'oubli (à implémenter - voir [BACKEND1-AMELIORATIONS-FUTURES.md](BACKEND1-AMELIORATIONS-FUTURES.md))
- ⏳ Export des données (à implémenter)

---

## 📊 Métriques du Backend 1

- **97 tests automatisés** (100% verts) ✅
- **10 fichiers de tests** (Feature + Unit)
- **7 documents** de documentation technique
- **4 rôles** utilisateur implémentés
- **17 événements** d'audit tracés
- **8 tâches** complétées sur 8

---

## 🧑‍💻 Équipe et répartition

### Backend 1 (Noura) ✅ TERMINÉ

- Inscription, connexion, sessions
- MFA obligatoire pour le personnel
- Verrouillage après 5 échecs
- Administration des comptes
- Journal d'audit

### Backend 2 (Bachir) 🔄 EN COURS

- Rendez-vous
- Dossiers médicaux
- Ordonnances PDF
- Chiffrement des dossiers

### Web React (Mohammed) ⏳ À VENIR

- Écrans patient, médecin, secrétaire, admin
- Intégration MFA (QR code)
- Cookie HttpOnly/Secure

### Mobile Expo (Imane) ⏳ À VENIR

- Connexion patient
- Rendez-vous
- Dossier
- SecureStore pour tokens

### Infrastructure (Mouad) ⏳ À VENIR

- Docker Compose
- Nginx (TLS, en-têtes, rate limiting)
- PostgreSQL
- Déploiement

---

## 🆘 Support et aide

### Problèmes courants

1. **Erreur de connexion base de données**
   - Vérifier `.env` (DB_HOST, DB_USERNAME, DB_PASSWORD)
   - Vérifier que PostgreSQL est démarré

2. **Tests échouent**
   - Exécuter `php artisan migrate:fresh`
   - Vérifier la configuration dans `phpunit.xml`

3. **MFA ne fonctionne pas**
   - Vérifier l'horloge système (synchronisation)
   - Tolérance de ±30 secondes

4. **Rate limiting bloque les requêtes**
   - Attendre 1 minute
   - Ou désactiver temporairement en dev

### Documentation Laravel

- [Laravel 12.x Documentation](https://laravel.com/docs/12.x)
- [Laravel Sanctum](https://laravel.com/docs/12.x/sanctum)
- [Laravel Testing](https://laravel.com/docs/12.x/testing)

### Sécurité

- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [RFC 6238 - TOTP](https://tools.ietf.org/html/rfc6238)

---

## 📝 Contribuer

### Standards de code

- **PSR-12** pour le style PHP
- **PHPStan niveau 5** (Larastan)
- **Coverage > 80%** pour les nouveaux fichiers
- **Documentation** pour toute nouvelle fonctionnalité

### Workflow Git

1. Créer une branche depuis `main`
2. Développer + tests
3. Créer une PR
4. 1 approbation requise
5. Pipeline CI verte
6. Merge (aucun push direct sur main)

### Tests requis

- Tests unitaires pour la logique métier
- Tests de feature pour les endpoints API
- Tests de sécurité pour les fonctionnalités sensibles

---

## 🎉 Statut du projet

**Backend 1 (Noura) : ✅ COMPLET**

Prêt pour l'intégration avec les autres parties du projet.

Prochaine étape : Coordination avec Bachir (Backend 2) pour les endpoints partagés et l'authentification.

---

**Documentation maintenue par : Noura**  
**Dernière mise à jour : 15 décembre 2026**  
**Version : 1.0.0**
