output "resource_group_name" {
  description = "Staging resource group."
  value       = azurerm_resource_group.staging.name
}

output "vm_id" {
  description = "Azure resource ID for scoping the future deployment identity."
  value       = azurerm_linux_virtual_machine.staging.id
}

output "vm_name" {
  description = "Staging VM name."
  value       = azurerm_linux_virtual_machine.staging.name
}

output "public_ipv4" {
  description = "Static public IPv4 address."
  value       = azurerm_public_ip.staging.ip_address
}

output "fqdn" {
  description = "Azure-generated DNS name when dns_label is set."
  value       = azurerm_public_ip.staging.fqdn
}
