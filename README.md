# SecureClinic

Application de gestion de dossiers médicaux sécurisée.

## 📋 État du projet

| Partie | Responsable | Statut | Documentation |
|--------|-------------|--------|---------------|
| **Backend 1** | Noura | ✅ **COMPLET** | [docs/BACKEND1-SYNTHESE.md](docs/BACKEND1-SYNTHESE.md) |
| Backend 2 | Bachir | 🔄 En cours | - |
| Web (React) | Mohammed | ⏳ À venir | - |
| Mobile (Expo) | Imane | ⏳ À venir | - |
| Infrastructure | Mouad | ⏳ À venir | - |

---

## 🚀 Backend 1 - Authentification (Noura) ✅

### Fonctionnalités complètes

- ✅ **Inscription sécurisée** (patients uniquement)
  - Validation stricte (email RFC+DNS, password 12+ chars)
  - Rate limiting 3/min
  - Argon2id pour hachage

- ✅ **Connexion avec MFA**
  - TOTP selon RFC 6238
  - MFA **obligatoire** pour le personnel (médecins, secrétaires, admins)
  - MFA **optionnel** pour les patients
  - Compatible Google Authenticator, Authy

- ✅ **Verrouillage automatique**
  - 5 échecs → 15 minutes de verrouillage
  - Messages d'erreur génériques (pas de fuite d'info)

- ✅ **Système de rôles**
  - 4 rôles : patient, doctor, secretary, admin
  - Autorisation côté serveur

- ✅ **Journal d'audit complet**
  - 17 types d'événements tracés
  - Contexte : IP, User-Agent, URL
  - Sanitization des valeurs sensibles

- ✅ **API d'administration**
  - CRUD utilisateurs
  - Déverrouillage de comptes
  - Réinitialisation de mots de passe
  - Gestion MFA

### Métriques

- **97 tests automatisés** (100% verts)
- **32 fichiers** créés/modifiés
- **10 documents** de documentation
- **19 endpoints** API
- **Production-ready**

### Documentation

📚 **[Commencez ici : GUIDE-DEMARRAGE-BACKEND1.md](docs/GUIDE-DEMARRAGE-BACKEND1.md)**

Autres documents :
- [BACKEND1-SYNTHESE.md](docs/BACKEND1-SYNTHESE.md) - Vue d'ensemble complète
- [systeme-roles.md](docs/systeme-roles.md) - Rôles et autorisation
- [API-inscription.md](docs/API-inscription.md) - API d'inscription
- [MFA-TOTP.md](docs/MFA-TOTP.md) - Authentification MFA
- [journal-audit.md](docs/journal-audit.md) - Journal d'audit
- [P2-DAST-ZAP.md](docs/P2-DAST-ZAP.md) - Tests DAST
- [P3-tests-securite.md](docs/P3-tests-securite.md) - Tests de sécurité

### Quick Start

```bash
# Installation
cd backend
.\setup-dev.ps1    # Windows
# ou
bash setup-dev.sh  # Linux/Mac

# Tests
php artisan test

# Lancement
php artisan serve
```

---

## 🔄 Backend 2 - Dossiers médicaux (Bachir)

### À implémenter

- Gestion des rendez-vous
- Dossiers médicaux des patients
- Ordonnances (PDF)
- Chiffrement des dossiers sensibles

### Points d'intégration avec Backend 1

- ✅ Utiliser l'authentification Sanctum existante
- ✅ Intégrer le journal d'audit pour tracer les accès aux dossiers
- ✅ Respecter les autorisations par rôle

### Point bloquant

⚠️ **PR #37** : Conflit sur `.github/workflows/ci.yml` avec main (à résoudre)

---

## 🌐 Web (React) - Mohammed

### À implémenter

- Écrans : patient, médecin, secrétaire, admin
- Formulaire d'inscription/connexion
- Affichage du QR code MFA
- Gestion des rendez-vous
- Visualisation des dossiers

### Points d'intégration avec Backend 1

- Endpoints API disponibles (voir [docs/GUIDE-DEMARRAGE-BACKEND1.md](docs/GUIDE-DEMARRAGE-BACKEND1.md))
- Tokens Sanctum (Bearer)
- Cookies HttpOnly/Secure recommandés

---

## 📱 Mobile (Expo) - Imane

### À implémenter

- Connexion patient
- Visualisation des rendez-vous
- Accès au dossier médical
- Notifications push

### Points d'intégration avec Backend 1

- Endpoints API disponibles
- Tokens à stocker dans SecureStore (Expo)
- Support MFA avec QR code

---

## 🛠️ Infrastructure (Mouad)

### À implémenter

- Configuration Docker Compose
- Configuration Nginx
  - En-têtes de sécurité (voir [docs/P2-DAST-ZAP.md](docs/P2-DAST-ZAP.md))
  - TLS/HTTPS
  - Rate limiting
- Configuration PostgreSQL production
- Monitoring et logs

---

## 🔐 Sécurité

### Conformité OWASP

Le Backend 1 protège contre :
- **API2:2023** - Broken Authentication
- **API4:2023** - Unrestricted Resource Access
- **API5:2023** - Broken Function Level Authorization
- **API8:2023** - Security Misconfiguration

### Tests de sécurité

- ✅ Larastan (PHPStan niveau 5)
- ✅ OWASP ZAP (DAST)
- ✅ SonarQube configuré
- ✅ 97 tests automatisés

---

## 🗂️ Structure du projet

```
SecureClinic/
├── backend/                # Backend Laravel (API REST)
│   ├── app/
│   │   ├── Enums/         # UserRole
│   │   ├── Http/Controllers/Api/
│   │   ├── Models/        # User, AuditLog
│   │   └── Services/      # TotpService, AuditService
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── tests/             # 97 tests
│   ├── setup-dev.ps1      # Script setup Windows
│   └── setup-dev.sh       # Script setup Linux/Mac
├── frontend/              # (À venir - Mohammed)
├── mobile/                # (À venir - Imane)
├── docs/                  # Documentation complète
│   ├── README.md          # Index documentation
│   ├── GUIDE-DEMARRAGE-BACKEND1.md  # ⭐ START HERE
│   ├── BACKEND1-SYNTHESE.md
│   └── ...                # 10 documents au total
├── .github/
│   └── workflows/
│       └── ci.yml         # Pipeline CI/CD
├── docker-compose.yml     # (À configurer - Mouad)
└── README.md              # Ce fichier
```

---

## 🧪 Tests

### Backend 1

```bash
cd backend

# Tous les tests (97 tests)
php artisan test

# Tests avec coverage
php artisan test --coverage

# Analyse statique
composer analyse
```

---

## 🚀 Déploiement

### Développement local

#### Backend
```bash
cd backend
.\setup-dev.ps1    # Windows
bash setup-dev.sh  # Linux/Mac
php artisan serve  # http://localhost:8000
```

#### Docker Compose (à venir)
```bash
docker compose up -d
```

### Production

Voir documentation infrastructure (Mouad).

---

## 📚 Documentation

### Pour commencer

1. **[docs/GUIDE-DEMARRAGE-BACKEND1.md](docs/GUIDE-DEMARRAGE-BACKEND1.md)** ⭐
   - Installation et configuration
   - Exemples d'utilisation de l'API
   - Dépannage

2. **[docs/README.md](docs/README.md)**
   - Index de toute la documentation

### Pour l'équipe

- **Bachir (Backend 2)** : Voir [docs/journal-audit.md](docs/journal-audit.md) pour intégrer l'audit
- **Mohammed (Web)** : Voir [docs/GUIDE-DEMARRAGE-BACKEND1.md](docs/GUIDE-DEMARRAGE-BACKEND1.md) pour les endpoints API
- **Imane (Mobile)** : Voir [docs/MFA-TOTP.md](docs/MFA-TOTP.md) pour l'intégration MFA
- **Mouad (Infra)** : Voir [docs/P2-DAST-ZAP.md](docs/P2-DAST-ZAP.md) pour les en-têtes Nginx

---

## 👥 Équipe

| Nom | Partie | Contact |
|-----|--------|---------|
| Noura | Backend 1 (Authentification) | ✅ Disponible |
| Bachir | Backend 2 (Dossiers médicaux) | - |
| Mohammed | Web (React) | - |
| Imane | Mobile (Expo) | - |
| Mouad | Infrastructure | - |

---

## 📝 Changelog

Voir [CHANGELOG-BACKEND1.md](CHANGELOG-BACKEND1.md) pour l'historique détaillé des modifications.

---

## 📄 Licence

Projet académique - Tous droits réservés

---

## 🎯 Prochaines étapes

### Immédiat

1. **Bachir** : Résoudre conflit PR #37 sur ci.yml
2. **Bachir** : Continuer Backend 2 (utiliser authentification Backend 1)
3. **Mouad** : Préparer environnement Docker Compose
4. **Mohammed** : Préparer structure frontend React
5. **Imane** : Préparer structure mobile Expo

### Court terme

1. Intégration Backend 1 ↔ Backend 2
2. Développement des interfaces Web et Mobile
3. Configuration infrastructure production
4. Tests d'intégration complets

---

**Statut global : 🟢 Backend 1 complet, Backend 2 en cours**

**Dernière mise à jour : 15 décembre 2026**
