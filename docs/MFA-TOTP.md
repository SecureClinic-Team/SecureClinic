# MFA (Multi-Factor Authentication) avec TOTP

Documentation du système d'authentification à deux facteurs de SecureClinic (Backend 1 - Noura).

## 🎯 Objectifs

- **MFA obligatoire** pour le personnel (doctor, secretary, admin)
- **MFA optionnel** pour les patients
- Implémentation **TOTP (RFC 6238)** compatible avec Google Authenticator, Authy, Microsoft Authenticator
- Sécurité renforcée contre les attaques par force brute

## 🔒 Exigences de sécurité

| Exigence | Implémentation |
|----------|----------------|
| **MFA obligatoire pour le personnel** | ✅ Connexion bloquée si MFA non activé |
| **TOTP standard (RFC 6238)** | ✅ Compatible avec toutes les apps d'authentification |
| **Secret sécurisé** | ✅ 160 bits d'entropie, stocké chiffré |
| **Codes à usage unique** | ✅ Validité de 30 secondes |
| **Tolérance temporelle** | ✅ Fenêtre de ±30 secondes |
| **Protection contre replay** | ✅ Le verrouillage de compte s'applique aussi aux codes MFA |

## 🏗️ Architecture

### TotpService

Service autonome implémentant TOTP selon RFC 6238 :

```php
namespace App\Services;

class TotpService
{
    // Génération de secret aléatoire (160 bits, base32)
    public function generateSecret(): string
    
    // Génération du code TOTP actuel
    public function getCurrentCode(string $secret): string
    
    // Vérification d'un code avec tolérance temporelle
    public function verifyCode(string $secret, string $code): bool
    
    // Génération d'URL pour QR code
    public function getQrCodeUrl(string $secret, string $email, string $issuer = 'SecureClinic'): string
    
    // Génération de codes de récupération
    public function generateRecoveryCodes(int $count = 8): array
}
```

**Paramètres TOTP :**

- **Période** : 30 secondes
- **Chiffres** : 6
- **Algorithme** : SHA-1 (standard, compatibilité maximale)
- **Fenêtre** : ±1 période (±30 secondes de tolérance)

## 📡 API Endpoints

### 1. Vérifier le statut MFA

```
GET /api/mfa/status
Authorization: Bearer {token}
```

**Réponse (200 OK) :**

```json
{
  "mfa_enabled": false,
  "mfa_required": true,
  "is_staff": true
}
```

### 2. Configuration MFA (étape 1)

```
POST /api/mfa/setup
Authorization: Bearer {token}
```

**Réponse (200 OK) :**

```json
{
  "message": "Scannez ce QR code avec votre application d'authentification.",
  "secret": "JBSWY3DPEHPK3PXP",
  "qr_code_url": "otpauth://totp/SecureClinic:user@example.com?secret=JBSWY3DPEHPK3PXP&issuer=SecureClinic&algorithm=SHA1&digits=6&period=30"
}
```

**Notes :**

- Le `secret` est généré et stocké dans `users.mfa_secret`
- Le `qr_code_url` peut être utilisé pour générer un QR code
- MFA n'est **pas encore activé** à cette étape

### 3. Activer MFA (étape 2)

```
POST /api/mfa/enable
Authorization: Bearer {token}
Content-Type: application/json

{
  "code": "123456"
}
```

**Réponse (200 OK) :**

```json
{
  "message": "MFA activé avec succès.",
  "mfa_enabled": true
}
```

**Erreurs :**

- **400** : Code invalide ou pas de setup en attente
- **422** : Validation échouée (format du code)

### 4. Désactiver MFA

```
POST /api/mfa/disable
Authorization: Bearer {token}
Content-Type: application/json

{
  "code": "123456"
}
```

**Réponse (200 OK) :**

```json
{
  "message": "MFA désactivé avec succès.",
  "mfa_enabled": false
}
```

**Erreurs :**

- **403** : Le personnel ne peut pas désactiver MFA
- **400** : Code invalide ou MFA non activé

### 5. Connexion avec MFA

```
POST /api/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "mfa_code": "123456"
}
```

**Flux de connexion :**

1. **Email + password uniquement** → Si MFA activé, retourne `requires_mfa_code: true`
2. **Email + password + mfa_code** → Connexion réussie si code valide

**Réponse si MFA requis (403 Forbidden) :**

```json
{
  "message": "Code d'authentification requis.",
  "requires_mfa_code": true
}
```

**Réponse si MFA non activé pour le personnel (403 Forbidden) :**

```json
{
  "message": "L'authentification à deux facteurs doit être activée pour votre compte.",
  "requires_mfa_setup": true
}
```

**Réponse si code MFA invalide (401 Unauthorized) :**

```json
{
  "message": "Code d'authentification invalide."
}
```

**Réponse de connexion réussie (200 OK) :**

```json
{
  "token": "1|abcdef123456...",
  "token_type": "Bearer",
  "user": {
    "id": 1,
    "name": "Dr. Médecin",
    "email": "doctor@example.com",
    "role": "doctor",
    "mfa_enabled": true
  }
}
```

## 🔄 Flux complet d'activation MFA

### Pour le personnel (obligatoire)

```
1. Personnel tente de se connecter
   POST /api/login { email, password }
   ↓
2. Réponse 403 : requires_mfa_setup = true + setup_token
   (jeton LIMITÉ, valable 15 min, droit « mfa:setup » seulement)
   ↓
3. Frontend : redirection vers page de configuration MFA
   ↓
4. Setup MFA
   POST /api/mfa/setup   (Authorization: Bearer {setup_token})
   → Réception : secret + qr_code_url
   ↓
5. Frontend : afficher le QR code
   (généré côté frontend avec la qr_code_url)
   ↓
6. Utilisateur : scanner le QR code avec Google Authenticator
   ↓
7. Utilisateur : saisir le code à 6 chiffres
   ↓
8. Activer MFA
   POST /api/mfa/enable { code: "123456" }   (Bearer {setup_token})
   → MFA activé, le jeton limité est supprimé (relogin_required = true)
   ↓
9. Connexion avec MFA
   POST /api/login { email, password, mfa_code }
   → Token retourné
```

### Pour les patients (optionnel)

```
1. Patient connecté consulte son profil
   ↓
2. Option : "Activer l'authentification à deux facteurs"
   ↓
3. POST /api/mfa/setup → secret + qr_code_url
   ↓
4. Scanner QR code
   ↓
5. POST /api/mfa/enable { code }
   ↓
6. MFA activé
```

### Jeton limité « mfa:setup »

- Remis uniquement quand le mot de passe est correct et que le personnel n'a pas encore activé son MFA.
- Valable 15 minutes, un seul à la fois (un nouveau login remplace le précédent).
- Accepté seulement par `POST /api/mfa/setup` et `POST /api/mfa/enable`.
- Refusé (403) partout ailleurs : données, `/user`, `/mfa/status`, `/mfa/disable`, `/admin/*` (middleware `full.token`).
- Supprimé dès que le MFA est activé : il faut se reconnecter avec le code à 6 chiffres.

## 🔐 Sécurité

### Stockage du secret

```php
// Le secret est stocké en base64 dans la colonne mfa_secret
$user->mfa_secret = $totpService->generateSecret(); // Base32
$user->save();
```

**⚠️ Le secret est sensible** : il doit être protégé comme un mot de passe.

**Recommandations :**

- ✅ Le secret est **caché** dans les réponses JSON (`$hidden` dans User model)
- ✅ Accès restreint aux endpoints MFA (authentification requise)
- ⏳ **TODO** : Chiffrer le secret en base de données (encryption at rest)

### Protection contre les attaques

| Attaque | Protection |
|---------|-----------|
| **Force brute** | ✅ Verrouillage après 5 échecs (s'applique aussi aux codes MFA) |
| **Replay attack** | ✅ Codes à usage unique (30s de validité) |
| **Time skew** | ✅ Tolérance de ±30 secondes |
| **Code invalide** | ✅ Message générique "Code invalide" |

### Compatibilité des applications

Le système est compatible avec toutes les applications TOTP standard :

- ✅ **Google Authenticator** (iOS, Android)
- ✅ **Microsoft Authenticator** (iOS, Android)
- ✅ **Authy** (iOS, Android, Desktop)
- ✅ **1Password** (tous supports)
- ✅ **Bitwarden** (tous supports)
- ✅ **FreeOTP** (open source)

## 🧪 Tests

### Tests fonctionnels (MfaTest.php)

- ✅ Statut MFA pour patients et personnel
- ✅ Configuration MFA (setup)
- ✅ Activation avec code valide/invalide
- ✅ Connexion avec MFA
- ✅ Désactivation (patients uniquement)
- ✅ Personnel bloqué sans MFA
- ✅ Validation du format du code

### Tests unitaires (TotpServiceTest.php)

- ✅ Génération de secret aléatoire
- ✅ Génération de code TOTP
- ✅ Vérification de code
- ✅ Génération d'URL QR code
- ✅ Codes de récupération
- ✅ Conformité RFC 6238

```bash
# Exécuter les tests MFA
php artisan test --filter=MfaTest
php artisan test --filter=TotpServiceTest
```

## 🎨 Intégration frontend

### Génération du QR code

Le backend retourne une URL `otpauth://`, le frontend doit générer le QR code :

**React (avec qrcode.react) :**

```javascript
import QRCode from 'qrcode.react';

function MfaSetup() {
  const [qrCodeUrl, setQrCodeUrl] = useState('');

  useEffect(() => {
    // Appeler POST /api/mfa/setup
    axios.post('/api/mfa/setup').then(response => {
      setQrCodeUrl(response.data.qr_code_url);
    });
  }, []);

  return (
    <div>
      <h2>Configurez l'authentification à deux facteurs</h2>
      <p>Scannez ce QR code avec votre application d'authentification</p>
      <QRCode value={qrCodeUrl} size={256} />
    </div>
  );
}
```

**Vanilla JavaScript (avec qrcode.js) :**

```javascript
// Installer: npm install qrcode
import QRCode from 'qrcode';

async function setupMfa() {
  const response = await fetch('/api/mfa/setup', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  const data = await response.json();
  
  // Générer le QR code dans un canvas
  const canvas = document.getElementById('qrcode');
  QRCode.toCanvas(canvas, data.qr_code_url, { width: 256 });
}
```

### Flux de connexion avec MFA

```javascript
async function login(email, password) {
  // Étape 1 : tentative de connexion
  let response = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  let data = await response.json();

  // Si MFA requis, demander le code
  if (data.requires_mfa_code) {
    const mfaCode = prompt('Code d\'authentification :');
    
    // Étape 2 : connexion avec code MFA
    response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, mfa_code: mfaCode })
    });
    
    data = await response.json();
  }

  if (response.ok) {
    localStorage.setItem('token', data.token);
    return data.user;
  }

  throw new Error(data.message);
}
```

## 📋 Checklist de déploiement

- [ ] MFA obligatoire pour le personnel configuré
- [ ] Tests de connexion avec MFA validés
- [ ] QR code généré correctement côté frontend
- [ ] Applications d'authentification testées (Google Authenticator, Authy, etc.)
- [ ] Messages d'erreur clairs pour l'utilisateur
- [ ] Documentation utilisateur fournie (comment scanner le QR code)
- [ ] Codes de récupération implémentés (optionnel, pour sécurité supplémentaire)

## 🔗 Prochaines étapes

1. ✅ **Tâche #5** : Système MFA (ce document)
2. ⏳ **Tâche #6** : Journal d'audit (logger les activations/désactivations MFA)
3. ⏳ **Tâche #7** : API d'administration (admin peut forcer activation MFA)
4. ⏳ **Amélioration** : Codes de récupération (backup codes)
5. ⏳ **Amélioration** : Chiffrement du mfa_secret en base

## 📚 Références

- [RFC 6238 - TOTP](https://tools.ietf.org/html/rfc6238)
- [RFC 4226 - HOTP](https://tools.ietf.org/html/rfc4226)
- [RFC 4648 - Base32](https://tools.ietf.org/html/rfc4648)
- [OWASP MFA Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html)
- [Google Authenticator Key URI Format](https://github.com/google/google-authenticator/wiki/Key-Uri-Format)
