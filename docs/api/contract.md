# SecureClinic — Contrat d’API Backend 2 (Clinique)

**Périmètre :** Backend 2 (Bachir) — rendez-vous, agendas, liste des patients, dossiers médicaux chiffrés, ordonnances PDF et journalisation des accès médicaux.  
**Authentification & rôles :** gérés par Backend 1 (Noura) via Laravel Sanctum (`Authorization: Bearer <token>` ou session cookie) et les rôles serveur `patient`, `doctor`, `secretary`, `admin`.  
**Règle fondamentale :** le client n’envoie **jamais** `patient_id` ni `role` pour s’identifier ; le serveur déduit toujours l’identité et les autorisations depuis l’utilisateur authentifié.

---

## 1. Conventions générales

- **Préfixe :** `/api`
- **Format JSON :** `{ "data": ... }` (enveloppe standard Laravel Resources).
- **Pagination bornée (API4 / ASVS V13.1) :** tous les endpoints de liste acceptent `?page=1&per_page=20` (défaut `20`, plafond strict `50`) et retournent `{ "data": [...], "links": {...}, "meta": {...} }`.
- **Horodatages :** ISO-8601 UTC (`2026-12-20T09:00:00Z`).
- **Limitation de débit (API4) :** `60 req/min` sur les routes authentifiées, `20 req/min` sur les opérations d’écriture/upload (`POST`), `5 req/min` sur `POST /api/login`.
- **Codes d’erreur génériques (A10 / ASVS V7.4) :** aucune trace ni nom de modèle Eloquent n’est exposé sur `/api/*` :
  - `401 Unauthorized` : `"Authentification requise."`
  - `403 Forbidden` : `"Accès refusé."` (rôle ou relation de soin non autorisé — API5 / API1)
  - `404 Not Found` : `"Ressource introuvable."` (ressource absente ou appartenant à un autre patient — anti-énumération API1)
  - `409 Conflict` : créneau déjà réservé (garanti par transaction + index unique partiel PostgreSQL/SQLite `WHERE status = 'planned'`)
  - `422 Unprocessable Entity` : validation métier/entrée échouée (annulation `< 24 h`, limite de **5 rendez-vous actifs** par patient atteinte [API6], faux PDF, PDF avec contenu actif, fichier `> 5 Mo`)
  - `429 Too Many Requests` : `"Trop de requêtes. Veuillez réessayer plus tard."`
  - `500 Internal Server Error` : `"Une erreur interne est survenue."` (lorsque `APP_DEBUG=false`)

---

## 2. Rendez-vous et agendas

| Méthode | Endpoint | Rôles autorisés | Description |
|---|---|---|---|
| `GET` | `/api/doctors` | Tous authentifiés | Liste des médecins (`id`, `name`, `specialty`) — aucun champ privé exposé (API3) |
| `GET` | `/api/doctors/{doctor}/slots` | Tous authentifiés | Créneaux libres ISO-8601 UTC d’un médecin (09:00 et 14:30 UTC, J+2 à J+6, hors créneaux `planned`) |
| `GET` | `/api/appointments` | `patient` | Rendez-vous du patient connecté uniquement |
| `POST` | `/api/appointments` | `patient` | Réserve un rendez-vous : `{ "doctor_id": 2, "starts_at": "2026-12-20T09:00:00Z" }` (`201` ; `422` si l'heure n'est pas un créneau offert (09:00 ou 14:30 UTC) ; `409` si déjà pris) |
| `DELETE` | `/api/appointments/{appointment}` | `patient` (propriétaire) | Annule un rendez-vous `planned` si `starts_at >= now + 24h` (`422` sinon, `404` si autre patient) |
| `GET` | `/api/agenda` | `doctor` | Agenda du médecin connecté uniquement (ses rendez-vous) |
| `GET` | `/api/staff/appointments` | `secretary` | Tous les rendez-vous de la clinique |
| `DELETE` | `/api/staff/appointments/{appointment}` | `secretary` | Annule un rendez-vous `planned` |

### Exemple `AppointmentResource` (`GET /api/appointments`)
```json
{
  "data": [
    {
      "id": 1,
      "doctor_id": 2,
      "doctor": "Dr Amina Benali",
      "specialty": "Médecine générale",
      "starts_at": "2026-12-20T09:00:00Z",
      "status": "planned"
    }
  ]
}
```

---

## 3. Patients et dossiers médicaux (chiffrés au repos)

| Méthode | Endpoint | Rôles autorisés | Description |
|---|---|---|---|
| `GET` | `/api/patients` | `doctor`, `secretary` | Médecin : **ses** patients uniquement ; Secrétaire : tous les patients (**champs administratifs seuls** `id`, `name`, `email`, `phone`, `last_visit`, aucune donnée médicale — API3) |
| `GET` | `/api/records` | Tous authentifiés (`patient`) | Dossiers médicaux du patient connecté (déchiffrés à la volée, accès journalisé) |
| `POST` | `/api/records` | `patient` uniquement (403 sinon) | Crée un dossier sur le compte connecté (`title` max 150, `details` max 2000, chiffré au repos) |
| `GET` | `/api/records/{record}` | Propriétaire uniquement | Lecture d’un dossier propre (`404` si autre utilisateur + tentative journalisée `denied`) |
| `GET` | `/api/patients/{patient}/records` | `doctor` traitant | Dossiers d’un patient suivi par ce médecin (`403` pour secrétaire, admin, patient ou autre médecin) |
| `POST` | `/api/patients/{patient}/records` | `doctor` traitant | Ajoute une entrée chiffrée `{ "title", "details?" }` au dossier du patient suivi |

### Garanties de sécurité
- **Chiffrement au repos :** `patient_records.title` et `patient_records.details` sont chiffrés via le cast `encrypted` de Laravel (AES-256-CBC + HMAC-SHA256) avant stockage en base.
- **Relation de soin :** un médecin ne peut consulter ou enrichir un dossier que s’il a une relation établie (rendez-vous, dossier ou ordonnance) avec ce patient.
- **Journalisation :** chaque lecture, création ou refus (`allowed` / `denied`) est enregistré dans `medical_access_logs` (append-only, aucune donnée médicale dans le journal).

---

## 4. Ordonnances PDF

| Méthode | Endpoint | Rôles autorisés | Description |
|---|---|---|---|
| `GET` | `/api/prescriptions` | `patient`, `doctor` | Patient : ses ordonnances ; Médecin : les ordonnances qu’il a émises (`403` secrétaire/admin) |
| `GET` | `/api/patients/{patient}/prescriptions` | `doctor` traitant | Ordonnances d’un patient suivi (`403` autres rôles / médecins) |
| `POST` | `/api/patients/{patient}/prescriptions` | `doctor` traitant | `multipart/form-data` : `medication` (≤ 255), `instructions` (≤ 2000), `issued_at?`, `pdf` (PDF réel ≤ 5 Mo) |
| `GET` | `/api/prescriptions/{prescription}/pdf` | Patient propriétaire ou médecin prescripteur | Téléchargement sécurisé du PDF depuis `storage/app/private` (`404` autre patient, `403` staff non autorisé) |

### Garanties de sécurité sur l’upload et le téléchargement PDF
- Validation Laravel (`file`, `mimes:pdf`, `mimetypes:application/pdf`, `max:5120` = 5 Mo) **+** vérification explicite de l’en-tête binaire `%PDF-`, du marqueur `%%EOF` et **rejet du contenu actif** (`/JavaScript`, `/JS`, `/OpenAction`, `/AA`, `/Launch`, `/EmbeddedFile`, `/RichMedia`, `/XFA`) dans `PrescriptionPdfStorage` (ASVS V12.2).
- **Chiffrement au repos sur disque (ASVS V6.2)** : les octets PDF sont chiffrés via `Crypt::encryptString` (AES-256-CBC + HMAC-SHA256) sous un nom **aléatoire UUID** (`prescriptions/<uuid>.pdf.enc`) dans le disque privé `local` (`storage/app/private`), jamais dans `public/` et jamais exposé dans les réponses JSON (`pdf_path` caché).
- Champs `medication` et `instructions` chiffrés au repos ; empreinte `pdf_sha256` vérifiée en temps constant (`hash_equals`) avant tout téléchargement (OWASP A08).
- En-têtes de téléchargement : `Content-Type: application/pdf`, `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store, max-age=0`.

---

## 5. Journal d’accès médical, indicateurs admin et mot de passe

| Méthode | Endpoint | Rôles autorisés | Description |
|---|---|---|---|
| `GET` | `/api/medical-access-logs` | `admin` | Journal paginé des accès aux dossiers/ordonnances (lecture seule, table append-only immuable) |
| `GET` | `/api/admin/indicators` | `admin` (`403` autres rôles) | Indicateurs de sécurité agrégés (`failed_logins_24h`, `locked_accounts`, `mfa_coverage`, `audit_events_24h`) — aucune donnée nominative |
| `POST` | `/api/user/change-password` | Tous connectés (jeton complet) | Changement de mot de passe (`current_password`, `password`, `password_confirmation`) — `throttle:5,1`, politique forte + non compromis, révocation des autres jetons, audit `password.changed` |

### Exemple `GET /api/admin/indicators`
```json
{
  "data": {
    "failed_logins_24h": 2,
    "locked_accounts": 1,
    "mfa_coverage": 67,
    "audit_events_24h": 15
  }
}
```
- `mfa_coverage` est un pourcentage entier arrondi, calculé uniquement sur le personnel (`doctor`, `secretary`, `admin`).

### Exemple `POST /api/user/change-password`
- **Entrée :** `{ "current_password": "...", "password": "...", "password_confirmation": "..." }`
- **Succès (`200`) :** `{ "message": "Mot de passe modifié avec succès." }`
- **Erreurs :** `422` (ancien mot de passe invalide avec message générique, mot de passe identique à l’ancien, ou politique 12+ caractères / complexité / compromis non respectée), `401` (non authentifié), `403` (jeton limité `mfa:setup`), `429` (`throttle:5,1`).

---

## 6. Alignement avec le frontend (`PR #56`) et Backend 1 (`feature/backend-auth`)

- Les valeurs de rôles suivent l’enum `UserRole` de Backend 1 : `patient`, `doctor`, `secretary`, `admin` *(le frontend pourra mapper `doctor` ↔ `medecin` et `secretary` ↔ `secretaire` si besoin)*.
- Les champs de réponse JSON utilisent `snake_case` (`starts_at`, `issued_at`, `created_at`, `last_visit`, `doctor_id`, `patient_id`) conformément à `GET /api/records` déjà repris par `frontend/src/api/records.ts`.
