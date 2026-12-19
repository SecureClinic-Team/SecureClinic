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

- Connexion patient avec `POST /api/login` et chargement du compte via `GET /api/user`.
- Restauration de session en validant le jeton auprès de l'API.
- Consultation des rendez-vous via `GET /api/appointments`.
- Consultation des médecins et créneaux via `GET /api/doctors` et `GET /api/doctors/{id}/slots`.
- Réservation via `POST /api/appointments`.
- Consultation des dossiers du compte connecté via `GET /api/records`.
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

Le dépôt n'expose pas de route de déconnexion/révocation serveur. La déconnexion mobile efface donc le jeton local ; elle ne révoque pas le jeton côté serveur. Noura doit confirmer ou fournir ce mécanisme avant de considérer la révocation complète. L'inscription et la MFA ne sont pas incluses dans ce périmètre mobile.

L'API `/user` actuelle ne renvoie pas le rôle. Les routes patient appliquent les autorisations côté serveur et renvoient 403 pour un compte qui n'est pas patient. Noura/Bachir doivent confirmer si le rôle doit être inclus dans le profil pour afficher un message plus explicite.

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
