# SecureClinic Mobile

Application Expo destinée aux patients. Elle utilise l'API Laravel du dépôt pour la connexion, les rendez-vous et la consultation du dossier médical.

## Prérequis

- Node.js 22.13 ou plus récent.
- npm.
- Un émulateur Android/iOS ou Expo Go compatible avec le SDK du projet.
- L'API SecureClinic démarrée avec des données de démonstration fictives.

## Installation et lancement

```powershell
cd mobile
Copy-Item .env.example .env
npm ci
npm start
```

Puis lancer `a` dans le terminal Expo pour Android ou `i` pour iOS. Pour démarrer directement : `npm run android` ou `npm run ios`.

## URL de l'API

Définir `EXPO_PUBLIC_API_URL` dans `mobile/.env` comme origine de l'API, sans suffixe `/api` :

```dotenv
EXPO_PUBLIC_API_URL=http://10.0.2.2:8080
```

`10.0.2.2` désigne la machine hôte depuis l'émulateur Android. Pour un appareil physique, utiliser l'adresse IP locale de la machine qui exécute l'API, avec le port `8080` par défaut dans `compose.yaml`. Sur le simulateur iOS, `http://localhost:8080` peut être utilisé. Le code exige HTTPS hors mode développement. Ne pas commiter `.env` ni un jeton.

## Fonctionnalités

- Connexion patient avec `POST /api/login`, prise en charge du défi TOTP si le compte est protégé par MFA, et chargement du compte via `GET /api/user`.
- Création d'un compte patient avec `POST /api/register` ; le rôle patient est imposé par le serveur et le mot de passe suit sa politique de sécurité.
- Révocation du jeton côté serveur via `POST /api/logout` à la déconnexion, puis suppression locale du jeton.
- Restauration de session en validant le jeton auprès de l'API.
- Consultation des rendez-vous via `GET /api/appointments`.
- Consultation des médecins et créneaux via `GET /api/doctors` et `GET /api/doctors/{id}/slots`.
- Réservation via `POST /api/appointments`.
- Annulation d'un rendez-vous via `DELETE /api/appointments/{id}`, selon les règles serveur (notamment délai minimal de 24 h).
- Consultation des dossiers du compte connecté via `GET /api/records`.
- Consultation des ordonnances via `GET /api/prescriptions` et ouverture/partage du PDF privé via `GET /api/prescriptions/{id}/pdf`.
- Messages d'erreur adaptés aux réponses HTTP, sans afficher le détail des erreurs serveur inconnues.

L'application ne transmet jamais un `patient_id` : le serveur détermine le patient depuis le jeton authentifié. Aucun dossier n'est conservé localement après fermeture de l'écran.

## Architecture

- `app/` : navigation Expo Router, connexion et écrans patient.
- `components/` : composants d'interface réutilisables.
- `contexts/` : état de session.
- `services/` : appels API et stockage sécurisé du jeton.
- `types/` : formats des ressources API.
- `constants/` et `utils/` : thème, dates et erreurs HTTP.

## Authentification et points à confirmer

Le code actuel du dépôt expose `POST /api/login` avec un jeton Bearer Sanctum, `GET /api/user` et les routes patient documentées dans `docs/api/contract.md`. Le jeton est stocké avec Expo SecureStore, puis supprimé de l'appareil à la déconnexion.

L'inscription mobile est réservée aux patients. Le serveur impose ce rôle et valide la politique de mot de passe. Pour un compte MFA, l'écran de connexion demande le code TOTP après le défi envoyé par l'API. La configuration MFA reste gérée par les outils du personnel et n'est pas exposée dans l'application patient.

Le rôle renvoyé par `/user` sert à refuser une session non patient dans cette application. Les autorisations restent appliquées par le serveur sur chaque route.

## Sécurité

- Le jeton n'est jamais placé dans AsyncStorage, les paramètres de navigation ou les logs.
- Expo SecureStore s'appuie sur les mécanismes sécurisés natifs Android/iOS.
- Les requêtes de production exigent HTTPS ; HTTP est réservé au développement local.
- Les réponses 401/403 ne provoquent pas l'affichage de données d'un autre utilisateur.
- Les données d'exemple de ce projet ne doivent jamais être remplacées par des données médicales réelles.

## Vérifications

```powershell
npm run lint
npm test
npm run typecheck
npx expo-doctor
```

Le job `mobile-check` de la CI exécute `npm ci`, `npm run lint --if-present` et `npm test --if-present`.
