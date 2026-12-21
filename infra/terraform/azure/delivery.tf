resource "azurerm_container_registry" "staging" {
  name                          = var.registry_name
  location                      = azurerm_resource_group.staging.location
  resource_group_name           = azurerm_resource_group.staging.name
  sku                           = "Basic"
  admin_enabled                 = false
  anonymous_pull_enabled        = false
  role_assignment_mode          = "LegacyRegistryPermissions"
  public_network_access_enabled = true
  tags                          = local.tags
}

resource "azurerm_user_assigned_identity" "github" {
  name                = "id-secureclinic-staging-github"
  location            = azurerm_resource_group.staging.location
  resource_group_name = azurerm_resource_group.staging.name
  tags                = local.tags
}

resource "azurerm_federated_identity_credential" "github" {
  name                      = "github-staging"
  user_assigned_identity_id = azurerm_user_assigned_identity.github.id
  audience                  = ["api://AzureADTokenExchange"]
  issuer                    = "https://token.actions.githubusercontent.com"
  subject                   = "repo:SecureClinic-Team@349056225/SecureClinic@1418109281:environment:staging"
}

resource "azurerm_role_assignment" "github_push" {
  scope                            = azurerm_container_registry.staging.id
  role_definition_name             = "AcrPush"
  principal_id                     = azurerm_user_assigned_identity.github.principal_id
  skip_service_principal_aad_check = true
}

resource "azurerm_role_assignment" "vm_pull" {
  scope                            = azurerm_container_registry.staging.id
  role_definition_name             = "AcrPull"
  principal_id                     = azurerm_linux_virtual_machine.staging.identity[0].principal_id
  skip_service_principal_aad_check = true
}

resource "azurerm_role_definition" "deploy" {
  name        = "SecureClinic staging VM deploy"
  scope       = azurerm_resource_group.staging.id
  description = "Read the staging VM and use the action Run Command for deployments."

  permissions {
    actions = [
      "Microsoft.Compute/virtualMachines/read",
      "Microsoft.Compute/virtualMachines/runCommand/action",
    ]
  }

  assignable_scopes = [azurerm_resource_group.staging.id]
}

resource "azurerm_role_assignment" "github_deploy" {
  scope                            = azurerm_linux_virtual_machine.staging.id
  role_definition_id               = azurerm_role_definition.deploy.role_definition_resource_id
  principal_id                     = azurerm_user_assigned_identity.github.principal_id
  skip_service_principal_aad_check = true
}
resource "azurerm_role_assignment" "github_registry_read" {
  scope                            = azurerm_container_registry.staging.id
  role_definition_name             = "Reader"
  principal_id                     = azurerm_user_assigned_identity.github.principal_id
  skip_service_principal_aad_check = true
}
