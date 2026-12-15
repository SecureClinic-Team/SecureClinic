# SecureClinic : application web

React, TypeScript et Vite. Node 22.

```
npm install
npm run dev      # http://localhost:5173
npm run lint
npm test
npm run build
```

## Organisation

```
src/
  pages/        une page par route (/connexion, /inscription)
  components/   éléments réutilisés (mise en page, champ de saisie)
  App.tsx       les routes
  index.css     les styles
```

## Règles de sécurité

- Aucun secret dans le code : tout ce qui est dans ce dossier est visible par le visiteur.
- L'inscription est réservée aux patients, sans choix de rôle.
- Les messages d'erreur restent génériques.
- La validation du navigateur aide l'utilisateur ; l'API valide toujours de son côté.

Les pages ne sont pas encore reliées à l'API.
