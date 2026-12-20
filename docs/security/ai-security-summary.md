# Résumé IA des rapports de sécurité

La CI peut produire un résumé en français des constats déjà générés par ZAP, Composer Audit, npm Audit et Trivy. L’appel utilise l’API OpenAI Responses. Le modèle par défaut est `gpt-6-luna`; le dépôt peut le remplacer avec la variable GitHub Actions `OPENAI_MODEL`.

## Activation

Dans les paramètres GitHub du dépôt, ajouter un secret Actions nommé `OPENAI_API_KEY`. Ne pas le mettre dans un fichier `.env`, dans le code, dans un ticket ou dans le chat. Le job est limité aux événements `push` sur `main` et au lancement manuel du workflow sur `main`; il ne s’exécute pas sur les pull requests. Sans le secret, la CI dépose un artefact qui explique que le résumé est indisponible.

## Données transmises

Le script lit les artefacts des scans et en extrait au maximum 100 constats. Il envoie seulement le nom de la source, le niveau de gravité, un identifiant d’avis ou d’alerte, le nom du paquet ou de l’alerte et une courte indication de correction. Il n’envoie pas les rapports bruts, les extraits de code, les URL de ZAP, les corps de requête, les chemins locaux, les secrets ou les données médicales. Les valeurs texte sont réduites et filtrées. L’appel utilise `store: false` et une limite de sortie.

Les rapports restent des entrées non fiables. Le prompt demande au modèle de les traiter comme des données, de ne pas suivre leurs éventuelles instructions et de ne rien inventer. Le résumé est un avis à vérifier dans les rapports originaux; il n’exécute aucune commande, ne crée pas de PR et ne modifie ni le code ni les décisions des contrôles de sécurité. Le job d’IA est non bloquant, y compris en cas d’erreur API.

## Preuve et limites

Après activation, consulter l’artefact `ai-security-summary` et le résumé de l’étape dans GitHub Actions. L’API OpenAI peut entraîner des frais associés à l’organisation qui possède la clé. Aucun appel réel n’a été vérifié depuis cette branche tant que le secret n’est pas configuré et que le workflow n’a pas été exécuté sur GitHub. Les scans d’origine restent les preuves de référence.

Référence d’intégration : [OpenAI API quickstart](https://developers.openai.com/api/docs/quickstart), [Responses API](https://developers.openai.com/api/docs/guides/text?api-mode=responses).
