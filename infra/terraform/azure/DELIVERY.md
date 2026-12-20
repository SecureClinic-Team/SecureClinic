# Livraison Azure de SecureClinic

Le workflow `Azure Staging Delivery` attend les contrôles P10 du même commit de `main`. Il construit quatre images x64 sur GitHub Actions et les publie dans un registre Azure Basic privé. Le registre autorise un accès réseau public authentifié. L’accès anonyme et le compte administrateur du registre sont désactivés.

L’identité GitHub utilise OIDC avec l’environnement `staging`. Elle peut publier dans ce seul registre et déclencher une livraison sur cette seule VM. L’identité de la VM peut uniquement lire les images du registre. L’accès SSH est fermé par défaut. Le port 80 sert à la validation du certificat et le port 443 sert à Nginx. Le backend, PostgreSQL et les tableaux de bord ne sont pas publiés sur Internet.

## Configuration GitHub après validation du plan

1. Créer l’environnement `staging` et limiter les déploiements à la branche protégée `main`.
2. Configurer les variables de l’environnement `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `AZURE_VM_ID`, `AZURE_REGISTRY_LOGIN_SERVER` et `STAGING_HOST` à partir des sorties Terraform et de l’abonnement.
3. Déclencher une première fois `Azure Staging Delivery` sur `main`. Activer ensuite le déploiement automatique après la réussite de P10 via la variable de dépôt `STAGING_AUTO_DEPLOY=true`.

La VM télécharge la configuration du commit livré et les images par digest. Les identifiants applicatifs sont générés une fois sur la VM et restent dans un fichier privé. Le projet Compose conserve son nom et ses volumes entre les livraisons. Utiliser uniquement les données fictives de démonstration. Vérifier la sauvegarde de la clé, de PostgreSQL et du stockage des ordonnances avant de gérer des données persistantes.

## Offre d’essai

L’estimation de base pour 30 jours en North Central US est de 45,88 USD pour une VM B2als v2, le disque P6, l’adresse IPv4 Standard et Azure Container Registry Basic. L’estimation exclut le trafic sortant et le stockage au-delà des 10 Go inclus dans le registre. Vérifier le crédit et la limite de dépense de l’offre d’essai avant d’appliquer le plan. Le workflow effectue la compilation sur GitHub et utilise les couches déjà présentes dans le registre. Aucun service payant de compilation Azure n’est prévu.
