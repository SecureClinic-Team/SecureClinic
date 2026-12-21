# Résumé IA des rapports de sécurité

La CI peut produire un résumé en français des résultats déjà générés par ZAP, Composer Audit, npm Audit et Trivy. L’appel utilise l’API Gemini `generateContent`. Le modèle par défaut est `gemini-3.5-flash-lite`; le dépôt peut le remplacer avec la variable GitHub Actions `GEMINI_MODEL`.

## Activation

Dans les paramètres GitHub du dépôt, ajouter un secret Actions nommé `GEMINI_API_KEY` contenant une clé Google AI Studio. Ne pas la mettre dans un fichier `.env`, dans le code, dans un ticket ou dans le chat. Le job est limité aux événements `push` sur `main` et au lancement manuel du workflow sur `main`; il ne s’exécute pas sur les pull requests. Sans le secret, la CI dépose un artefact qui explique que le résumé est indisponible.

## Données transmises

Le script lit les artefacts des scans et en extrait au maximum 100 constats. À Gemini, il n’envoie que le nombre agrégé de constats par niveau de gravité et par nom de rapport d’outil. Les noms de paquets, identifiants de vulnérabilité, détails d’alerte, rapports bruts, extraits de code, URL de ZAP, chemins locaux, secrets et données médicales ne sont pas transmis. La génération a une limite de sortie et un délai d’attente.

Les rapports restent des entrées non fiables. Le prompt demande au modèle de traiter les compteurs comme des données, de ne suivre aucune instruction qu’ils contiendraient et de ne rien inventer. Le résumé est un avis à vérifier dans les rapports originaux; il n’exécute aucune commande, ne crée pas de PR et ne modifie ni le code ni les décisions des contrôles de sécurité. Le job d’IA est non bloquant, y compris en cas d’erreur API.

Le niveau gratuit Gemini permet actuellement l’usage de `gemini-3.5-flash-lite`, mais Google indique que le contenu soumis au niveau gratuit peut servir à améliorer ses produits et être examiné par des personnes. L’agrégation réduit les informations transmises, sans rendre les données automatiquement non confidentielles. Ne pas utiliser le niveau gratuit si les compteurs de sécurité du dépôt sont considérés comme confidentiels. Voir les [conditions Gemini API](https://ai.google.dev/gemini-api/terms) et la [tarification et disponibilité des modèles](https://ai.google.dev/gemini-api/docs/pricing).

## Preuve et limites

Après activation, consulter l’artefact `ai-security-summary` et le résumé de l’étape dans GitHub Actions. Les quotas gratuits peuvent être limités et changer. Aucun appel réel n’a été vérifié depuis cette branche tant que le secret n’est pas configuré et que le workflow n’a pas été exécuté sur GitHub. Les scans d’origine restent les preuves de référence.

Référence d’intégration : [Gemini API generateContent REST](https://ai.google.dev/api/generate-content), [Google AI Studio API keys](https://aistudio.google.com/api-keys).
