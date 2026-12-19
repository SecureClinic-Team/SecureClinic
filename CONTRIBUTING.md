# Contribuer à SecureClinic

## Branches et livraison

- Utiliser `feature/` pour une fonctionnalité, `fix/` pour une correction, `ci/` pour la pipeline et `docs/` pour la documentation.
- Quand une issue existe, inclure son numéro : `fix/123-login-lockout`.
- Une branche correspond à une pull request; ne jamais pousser directement sur `main`.
- Chaque pull request nécessite une revue approuvée et les checks requis verts.
- Réserver les branches aux changements d’une seule issue ou d’une pratique afin de garder les PR indépendantes.

## Suivi de sécurité

Suivre chaque vulnérabilité dans cet ordre : détection → issue avec propriétaire et sévérité → branche dédiée avec numéro d’issue → PR avec `Closes #n` → revue approuvée → fusion et fermeture automatique de l’issue.

Utiliser le modèle de vulnérabilité dans `.github/ISSUE_TEMPLATE/vulnerability.md` et le modèle PR dans `.github/pull_request_template.md`. Ajouter les preuves de détection et de correction à la fiche de pratique concernée. Ne jamais placer de secret, donnée médicale réelle ou identifiant personnel dans une issue, une PR ou un log.

## GitHub Projects et labels

Classer les issues avec le label de sécurité approprié et les suivre dans le GitHub Project de l’équipe. Les noms de labels et le Project doivent être vérifiés dans les paramètres GitHub du dépôt; les fichiers locaux ne les créent pas.

## Jobs CI

- Garder un job par outil et conserver son nom stable; ne jamais le renommer.
- Le responsable de P6 gère les checks requis et les règles de protection.

## Utilisation de l’IA

- Ne jamais fournir à un outil d’IA un secret, mot de passe, clé, token ou donnée réelle.
- L’auteur doit relire, scanner et expliquer tout code généré par une IA.

## Failles volontaires

Créer les failles volontaires uniquement dans une branche dédiée, jamais dans `main` ni dans un environnement exposé.

## Collaboration

Signaler à l’équipe tout blocage qui dure plus de 48 heures.
