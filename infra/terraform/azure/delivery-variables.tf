variable "registry_name" {
  description = "Globally unique name for the dedicated Basic container registry."
  type        = string
  nullable    = false

  validation {
    condition     = can(regex("^[a-z0-9]{5,50}$", var.registry_name))
    error_message = "Use 5 to 50 lowercase letters and digits for the registry name."
  }
}

output "registry_login_server" {
  description = "Azure Container Registry login hostname."
  value       = azurerm_container_registry.staging.login_server
}

output "github_oidc_client_id" {
  description = "Client ID for GitHub Actions OIDC."
  value       = azurerm_user_assigned_identity.github.client_id
}

output "github_oidc_tenant_id" {
  description = "Tenant ID for GitHub Actions OIDC."
  value       = azurerm_user_assigned_identity.github.tenant_id
}
