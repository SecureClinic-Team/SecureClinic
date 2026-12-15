# Contribuer à SecureClinic

## Branches et livraison

- Utiliser les préfixes `feature/`, `ci/` ou `docs/`.
- Une branche correspond à une pull request.
- Chaque pull request nécessite une revue approuvée et des checks verts.
- Ne jamais pousser directement sur `main`.

## Jobs CI

- Garder un job par outil et conserver son nom stable; ne jamais le renommer.
- Le responsable de P6 ajoute le nom du job aux checks requis.

## Utilisation de l'IA

- Ne jamais fournir à un outil d'IA un secret, mot de passe, clé, token ou donnée réelle.
- L'auteur doit relire, scanner et expliquer tout code généré par une IA.

## Failles volontaires

Créer les failles volontaires uniquement dans une branche dédiée, jamais dans `main` ni dans un environnement exposé.

## Traçabilité

Suivre chaque faille dans cet ordre : faille → ticket → branche → pull request (`Closes #n`) → revue → fermeture.

Signaler à l'équipe tout blocage qui dure plus de 48 heures.

## Modèle de pull request

Le modèle de pull request existe déjà dans `.github/pull_request_template.md`.
