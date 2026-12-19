# TODO - Équipe SecureClinic

Fichier de suivi des tâches pour l'équipe complète.

---

## ✅ Backend 1 (Noura) - **TERMINÉ**

Toutes les tâches sont complètes. Backend 1 prêt pour l'intégration.

**Livrables** :
- [x] P3 - Tests de sécurité automatisés
- [x] Système de rôles (4 rôles)
- [x] API d'inscription
- [x] Verrouillage après 5 échecs
- [x] MFA TOTP (obligatoire personnel)
- [x] Journal d'audit (17 événements)
- [x] API d'administration
- [x] 97 tests automatisés
- [x] 10 documents de documentation
- [x] Scripts de setup (Bash + PowerShell)

**Documentation** : `docs/BACKEND1-SYNTHESE.md`

---

## 🔄 Backend 2 (Bachir) - **EN COURS**

### Points bloquants à résoudre

- [ ] **URGENT** : Résoudre conflit PR #37 sur `.github/workflows/ci.yml` avec main
  - Fichier en conflit : `.github/workflows/ci.yml`
  - Branche : (vérifier avec Bachir)
  - Action : Merger main dans la branche, résoudre conflits, force push

### Tâches à compléter

#### Rendez-vous
- [ ] Modèle `Appointment`
  - Champs : patient_id, doctor_id, date, time, status, notes
- [ ] `AppointmentController`
  - `GET /api/appointments` - Liste (filtrée par rôle)
  - `POST /api/appointments` - Créer (secretary, patient)
  - `PATCH /api/appointments/{id}` - Modifier
  - `DELETE /api/appointments/{id}` - Annuler
- [ ] Tests : `AppointmentTest.php`
- [ ] **Intégration Backend 1** : Utiliser `AuditService` pour tracer les créations/modifications

#### Dossiers médicaux
- [ ] Modèle `MedicalRecord`
  - Champs : patient_id, doctor_id, diagnosis, treatment, notes, attachments, encrypted_data
- [ ] `MedicalRecordController`
  - `GET /api/records` - Liste (doctor: tous, patient: siens uniquement)
  - `POST /api/records` - Créer (doctor uniquement)
  - `GET /api/records/{id}` - Consulter
  - `PATCH /api/records/{id}` - Modifier (doctor uniquement)
- [ ] Chiffrement des champs sensibles
  - Utiliser `Crypt::encrypt()` pour `encrypted_data`
  - Clé séparée de `APP_KEY`
- [ ] Tests : `MedicalRecordTest.php`
- [ ] **Intégration Backend 1** : Utiliser `AuditService` pour tracer TOUS les accès
  - `AuditLog::EVENT_RECORD_CREATED`
  - `AuditLog::EVENT_RECORD_VIEWED`
  - `AuditLog::EVENT_RECORD_UPDATED`
  - `AuditLog::EVENT_RECORD_DELETED`

#### Ordonnances
- [ ] Modèle `Prescription`
  - Champs : patient_id, doctor_id, medication, dosage, duration, pdf_path
- [ ] `PrescriptionController`
  - `GET /api/prescriptions` - Liste
  - `POST /api/prescriptions` - Créer (doctor)
  - `GET /api/prescriptions/{id}/download` - Télécharger PDF
- [ ] Génération PDF (Laravel Snappy ou TCPDF)
- [ ] Tests : `PrescriptionTest.php`
- [ ] **Intégration Backend 1** : Utiliser `AuditService` pour tracer téléchargements

### Points d'intégration avec Backend 1

✅ **Authentification** : Utiliser Sanctum (déjà configuré)
```php
Route::middleware(['auth:sanctum'])->group(function () {
    // Vos routes ici
});
```

✅ **Autorisation** : Utiliser les rôles existants
```php
if (!$request->user()->hasRole(UserRole::DOCTOR)) {
    abort(403, 'Accès réservé aux médecins.');
}
```

✅ **Audit** : Intégrer AuditService
```php
use App\Services\AuditService;

// Dans le contrôleur
public function __construct(private AuditService $auditService) {}

// Exemple : tracer la consultation d'un dossier
$this->auditService->log(
    \App\Models\AuditLog::EVENT_RECORD_VIEWED,
    "Consultation du dossier médical #{$record->id}",
    $request->user(),
    $record,
    severity: 'info'
);
```

### Documentation à créer

- [ ] `docs/API-rendez-vous.md`
- [ ] `docs/API-dossiers-medicaux.md`
- [ ] `docs/API-ordonnances.md`
- [ ] `docs/chiffrement-donnees.md`

---

## 🌐 Web React (Mohammed) - **À VENIR**

### Préparation

- [ ] Initialiser projet React (Vite recommandé)
- [ ] Installer dépendances
  - axios ou fetch pour API
  - react-router-dom pour routing
  - qrcode.react pour affichage QR MFA
  - Tailwind CSS ou Material-UI

### Authentification

- [ ] Page `/login`
  - Formulaire email + password
  - Champ MFA code (si MFA activé)
  - Gestion des erreurs (messages génériques)
- [ ] Page `/register` (patients uniquement)
  - Formulaire nom + email + password
  - Validation côté client (12+ chars, etc.)
- [ ] Gestion des tokens
  - Stocker dans cookie HttpOnly/Secure
  - Ou localStorage avec précautions
  - Refresh automatique si expiré

### MFA

- [ ] Page `/mfa/setup`
  - Afficher QR code (depuis API `POST /api/mfa/setup`)
  - Utiliser `qrcode.react` ou similaire
  - Champ pour code TOTP
  - Bouton "Activer"
- [ ] Page `/mfa/status`
  - Afficher statut MFA
  - Bouton "Activer" si désactivé
  - Bouton "Désactiver" si activé

### Interfaces par rôle

#### Patient
- [ ] Dashboard patient
  - Mes rendez-vous
  - Mon dossier médical
  - Mes ordonnances
- [ ] Page `/appointments` - Prendre rendez-vous
- [ ] Page `/records` - Consulter mon dossier

#### Médecin
- [ ] Dashboard médecin
  - Rendez-vous du jour
  - Patients récents
- [ ] Page `/patients` - Liste patients
- [ ] Page `/patients/{id}` - Dossier patient
  - Consulter historique
  - Ajouter diagnostic/traitement
  - Créer ordonnance

#### Secrétaire
- [ ] Dashboard secrétaire
  - Rendez-vous du jour
  - Calendrier
- [ ] Page `/appointments` - Gérer rendez-vous
  - Créer, modifier, annuler
- [ ] Page `/patients` - Liste patients (lecture seule)

#### Admin
- [ ] Dashboard admin
  - Statistiques utilisateurs
  - Logs d'audit récents
- [ ] Page `/admin/users` - Gestion utilisateurs
  - Liste, créer, modifier, supprimer
  - Déverrouiller comptes
  - Réinitialiser mots de passe
  - Forcer MFA

### Intégration API Backend 1

📚 **Documentation** : `docs/GUIDE-DEMARRAGE-BACKEND1.md`

**Endpoints disponibles** :
- `POST /api/register` - Inscription
- `POST /api/login` - Connexion
- `GET /api/user` - Profil
- `GET /api/mfa/status` - Statut MFA
- `POST /api/mfa/setup` - Setup MFA (récupérer QR)
- `POST /api/mfa/enable` - Activer MFA
- `POST /api/mfa/disable` - Désactiver MFA
- `GET /api/admin/users` - Liste utilisateurs (admin)
- ... (voir documentation complète)

**Headers requis** :
```javascript
headers: {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`,
  'Accept': 'application/json'
}
```

### Tests

- [ ] Tests unitaires (Jest + React Testing Library)
- [ ] Tests E2E (Cypress ou Playwright)

---

## 📱 Mobile Expo (Imane) - **À VENIR**

### Préparation

- [ ] Initialiser projet Expo
- [ ] Installer dépendances
  - axios pour API
  - react-navigation pour navigation
  - expo-secure-store pour tokens
  - expo-camera pour scanner QR (optionnel)
  - react-native-svg pour afficher QR

### Authentification

- [ ] Écran `/login`
  - Formulaire email + password
  - Champ MFA code
  - Biométrie (Touch ID / Face ID) si disponible
- [ ] Gestion tokens
  - Stocker dans SecureStore
  - Refresh automatique

### MFA

- [ ] Écran `/mfa/setup`
  - Afficher QR code
  - Champ pour code TOTP
  - Bouton "Activer"

### Interfaces patient (scope initial)

- [ ] Dashboard patient
  - Prochains rendez-vous
  - Accès rapide au dossier
- [ ] Écran `/appointments`
  - Liste rendez-vous
  - Prendre nouveau rendez-vous
- [ ] Écran `/records`
  - Consulter dossier médical
  - Télécharger ordonnances

### Notifications push

- [ ] Configuration Firebase Cloud Messaging
- [ ] Notifications rappel rendez-vous
- [ ] Notifications sécurité (connexion nouveau device)

### Intégration API Backend 1

Mêmes endpoints que Web React (voir ci-dessus).

**Stockage token** :
```javascript
import * as SecureStore from 'expo-secure-store';

// Sauvegarder
await SecureStore.setItemAsync('auth_token', token);

// Récupérer
const token = await SecureStore.getItemAsync('auth_token');

// Supprimer
await SecureStore.deleteItemAsync('auth_token');
```

### Tests

- [ ] Tests unitaires (Jest)
- [ ] Tests E2E (Detox)

---

## 🛠️ Infrastructure (Mouad) - **À VENIR**

### Docker Compose

- [ ] Fichier `docker-compose.yml` complet
  - Service backend (Laravel)
  - Service frontend (React)
  - Service postgres
  - Service nginx
  - Service redis (cache)
- [ ] Réseaux isolés (frontend, backend, database)
- [ ] Volumes persistants pour données
- [ ] Variables d'environnement sécurisées

### Nginx

- [ ] Configuration TLS/HTTPS
  - Certificat Let's Encrypt (production)
  - Certificat auto-signé (développement)
- [ ] En-têtes de sécurité **CRITIQUES**
  ```nginx
  add_header Content-Security-Policy "default-src 'self'";
  add_header X-Frame-Options "DENY";
  add_header X-Content-Type-Options "nosniff";
  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";
  ```
  📚 Voir `docs/P2-DAST-ZAP.md` pour la liste complète
- [ ] Rate limiting Nginx
  ```nginx
  limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
  limit_req zone=api burst=20 nodelay;
  ```
- [ ] Reverse proxy vers backend Laravel
- [ ] Serveur statique pour frontend React

### PostgreSQL

- [ ] Configuration production
  - Mot de passe fort
  - User séparé par service (backend, audit)
  - Pas de root en production
- [ ] Backups automatiques
  - Snapshot quotidien
  - Rétention 30 jours minimum
  - Test de restauration mensuel
- [ ] Réplication (optionnel)

### Monitoring et Logs

- [ ] Logs centralisés
  - ELK Stack (Elasticsearch, Logstash, Kibana)
  - Ou Loki + Grafana
- [ ] Métriques
  - Prometheus + Grafana
  - Uptime, latence, erreurs
- [ ] Alertes
  - Slack ou Email
  - Critères : downtime, erreurs critiques, disk full

### CI/CD

- [ ] Pipeline GitHub Actions complet
  - Build
  - Tests (backend, frontend)
  - Larastan
  - OWASP ZAP
  - SonarQube
  - Deploy staging (auto)
  - Deploy production (manuel)
- [ ] Rollback automatique si erreurs

### Documentation

- [ ] `docs/INFRASTRUCTURE.md`
  - Architecture complète
  - Schémas de déploiement
- [ ] `docs/DEPLOIEMENT.md`
  - Procédure de déploiement pas à pas
  - Checklist pré-production
- [ ] `docs/MONITORING.md`
  - Dashboards Grafana
  - Alertes configurées

---

## 🔄 Coordination inter-équipes

### Réunions recommandées

- [ ] **Réunion Backend 1 ↔ Backend 2** (Noura + Bachir)
  - Résoudre conflit PR #37
  - Intégrer AuditService dans Backend 2
  - Partager modèle User et rôles

- [ ] **Réunion Backend ↔ Frontend** (Bachir + Mohammed)
  - Valider contrats API
  - Format des réponses JSON
  - Codes d'erreur standardisés

- [ ] **Réunion Backend ↔ Mobile** (Bachir + Imane)
  - Valider contrats API
  - Gestion tokens (SecureStore)
  - Push notifications (endpoint à créer?)

- [ ] **Réunion Infra ↔ Tous** (Mouad + équipe)
  - Architecture de déploiement
  - Variables d'environnement
  - Procédure de mise en production

### Points de synchronisation

#### Backend 1 → Backend 2
- ✅ Authentification Sanctum
- ✅ Modèle User avec rôles
- ✅ AuditService (à intégrer dans Backend 2)
- ✅ Enum UserRole

#### Backend → Frontend/Mobile
- ✅ API REST documentée
- ✅ Format JSON standardisé
- ✅ Codes HTTP corrects
- ⏳ Contrats API à valider ensemble

#### Backend → Infra
- ✅ Dockerfile backend prêt
- ⏳ Variables d'environnement à lister
- ⏳ Configuration Nginx à créer

---

## 📊 Métriques du projet

### Avancement global

| Partie | Progression | Tests | Documentation |
|--------|-------------|-------|---------------|
| Backend 1 | 100% ✅ | 97 tests ✅ | 10 docs ✅ |
| Backend 2 | ~20% 🔄 | 0 tests | 0 docs |
| Web | 0% ⏳ | - | - |
| Mobile | 0% ⏳ | - | - |
| Infra | 0% ⏳ | - | - |

**Projet global : ~20% complet**

### Objectifs court terme (2 semaines)

- [ ] Backend 2 : 80% complet (rendez-vous + dossiers)
- [ ] Web : Structure de base + authentification
- [ ] Mobile : Structure de base + authentification
- [ ] Infra : Docker Compose fonctionnel en local

---

## 🚨 Points d'attention

### Sécurité

⚠️ **CRITIQUE** : Nginx doit avoir les en-têtes de sécurité (voir `docs/P2-DAST-ZAP.md`)
⚠️ **IMPORTANT** : Chiffrement des dossiers médicaux (Backend 2)
⚠️ **IMPORTANT** : Cookies HttpOnly/Secure en production (Frontend)
⚠️ **IMPORTANT** : Backups automatiques PostgreSQL (Infra)

### Performance

⚠️ Pagination sur toutes les listes (users, appointments, records)
⚠️ Cache Redis pour sessions et tokens
⚠️ Index database sur colonnes fréquemment recherchées

### Conformité

⚠️ RGPD : Export des données utilisateur (à implémenter)
⚠️ RGPD : Droit à l'oubli (à implémenter)
⚠️ Logs d'audit : Rétention 3 ans minimum (médical)

---

## 📞 Contacts

| Nom | Partie | Statut |
|-----|--------|--------|
| Noura | Backend 1 | ✅ Disponible pour questions |
| Bachir | Backend 2 | 🔄 En développement |
| Mohammed | Web | ⏳ À démarrer |
| Imane | Mobile | ⏳ À démarrer |
| Mouad | Infra | ⏳ À démarrer |

---

**Dernière mise à jour : 15 décembre 2026**  
**Prochaine révision : [Date à définir]**
