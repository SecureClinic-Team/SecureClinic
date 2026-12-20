# Infrastructure Azure de préproduction

Ce module crée un groupe de ressources, un réseau virtuel Azure (l’équivalent du VPC), un sous-réseau, un groupe de sécurité, une adresse IPv4 publique Standard et une VM Ubuntu 24.04 LTS. L’adresse publique de la VM fournit l’accès Internet explicite requis pour les mises à jour et les téléchargements. Le sous-réseau désactive la sortie implicite. Voir la [documentation Azure sur les accès sortants](https://learn.microsoft.com/azure/virtual-network/ip-services/default-outbound-access).

La configuration réseau autorise HTTPS sur le port 443. L’ouverture de HTTP pour une redirection ou un challenge TLS est optionnelle. SSH peut être autorisé pour une seule adresse IPv4 d’administration. L’authentification SSH par mot de passe est désactivée. La VM installe Docker et Compose avec cloud-init. Le déploiement ultérieur réutilisera les [fichiers Compose de l’équipe](../../../compose.yaml) et leur [variante TLS](../../../compose.tls.yaml). Seul Nginx publiera un port. La configuration de déploiement devra publier Nginx sur `443`, installer un certificat de confiance et définir l’URL HTTPS de l’application.

## Offre d’essai

- La taille prévue est `Standard_B2ats_v2` (1 Gio), à confirmer par région et quota. Pour cette taille, construire les images en CI et vérifier la mémoire avec la pile complète. `Standard_B2als_v2` (4 Gio) permet un essai de repli après recalcul du coût.
- Inclure le disque Premium SSD de 64 Gio, l’IPv4 Standard et le trafic sortant dans l’estimation. Vérifier le crédit restant et sa date d’expiration dans Azure. Conserver la limite de dépense de l’offre d’essai.
- Avant la fin de l’essai, exporter les preuves et les données de démonstration utiles. La suppression planifiée du groupe de ressources de staging doit être revue avant exécution.

## Vérification et plan

Depuis ce dossier, `terraform init -backend=false`, `terraform fmt -check` et `terraform validate` vérifient les fichiers localement.

Pour la préparation du plan Azure, vérifier d’abord que `Microsoft.Compute` et `Microsoft.Network` sont inscrits sur l’abonnement. Le fournisseur Terraform est configuré pour laisser ces inscriptions sous le contrôle de l’administrateur. Sélectionner l’abonnement d’essai avec Azure CLI et définir `ARM_SUBSCRIPTION_ID` sur son identifiant. Copier `staging.tfvars.example` vers `staging.tfvars`, saisir la région confirmée et la clé SSH **publique**. Les fichiers de variables locaux, le plan et l’état Terraform sont exclus de Git.

```sh
terraform init
terraform plan -var-file=staging.tfvars -out=staging.tfplan
terraform show staging.tfplan
```

Présenter le plan et l’estimation Azure avant toute application. Si l’état Terraform est partagé, prévoir un conteneur Azure Blob privé avec accès Microsoft Entra et verrouillage d’état dans une étape de préparation séparée. Voir le [backend Terraform Azure](https://developer.hashicorp.com/terraform/language/backend/azurerm).

## GitHub Actions et OIDC

L’étape de déploiement utilisera une identité Azure dédiée et la [fédération GitHub OIDC](https://learn.microsoft.com/azure/developer/github/connect-from-azure-openid-connect). Restreindre le sujet de fédération à `repo:SecureClinic-Team@349056225/SecureClinic@1418109281:environment:staging` et l’environnement GitHub à `main`. Donner à l’identité les seules permissions requises sur la cible de staging. Pour cette étape, GitHub utilisera l’identifiant client, le tenant, l’abonnement et un jeton OIDC de courte durée. La clé SSH privée et les secrets d’application restent hors de Terraform et du dépôt.

Le job de déploiement dépendra des contrôles P10 sur le même commit et vérifiera ensuite le web et l’API en HTTPS. Préparer l’identité fédérée et les variables GitHub après validation de l’infrastructure.
