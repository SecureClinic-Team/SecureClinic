locals {
  name           = "secureclinic-staging"
  admin_username = "azureadmin"

  tags = {
    application = "SecureClinic"
    environment = "staging"
    managed_by  = "Terraform"
  }
}

resource "azurerm_resource_group" "staging" {
  name     = "rg-${local.name}"
  location = var.location
  tags     = local.tags
}

resource "azurerm_virtual_network" "staging" {
  name                = "vnet-${local.name}"
  location            = azurerm_resource_group.staging.location
  resource_group_name = azurerm_resource_group.staging.name
  address_space       = ["10.73.0.0/16"]
  tags                = local.tags
}

resource "azurerm_subnet" "staging" {
  name                            = "staging"
  resource_group_name             = azurerm_resource_group.staging.name
  virtual_network_name            = azurerm_virtual_network.staging.name
  address_prefixes                = ["10.73.1.0/24"]
  default_outbound_access_enabled = false
}

resource "azurerm_public_ip" "staging" {
  name                = "pip-${local.name}"
  location            = azurerm_resource_group.staging.location
  resource_group_name = azurerm_resource_group.staging.name
  allocation_method   = "Static"
  sku                 = "Standard"
  domain_name_label   = var.dns_label
  tags                = local.tags
}

resource "azurerm_network_security_group" "staging" {
  name                = "nsg-${local.name}"
  location            = azurerm_resource_group.staging.location
  resource_group_name = azurerm_resource_group.staging.name
  tags                = local.tags
}

resource "azurerm_network_security_rule" "web" {
  name                        = "allow-public-web"
  priority                    = 100
  direction                   = "Inbound"
  access                      = "Allow"
  protocol                    = "Tcp"
  source_port_range           = "*"
  source_address_prefix       = "Internet"
  destination_port_ranges     = var.enable_http ? ["80", "443"] : ["443"]
  destination_address_prefix  = "*"
  resource_group_name         = azurerm_resource_group.staging.name
  network_security_group_name = azurerm_network_security_group.staging.name
}

resource "azurerm_network_security_rule" "admin_ssh" {
  count = var.admin_ssh_ipv4 == null ? 0 : 1

  name                        = "allow-admin-ssh"
  priority                    = 110
  direction                   = "Inbound"
  access                      = "Allow"
  protocol                    = "Tcp"
  source_port_range           = "*"
  source_address_prefix       = "${var.admin_ssh_ipv4}/32"
  destination_port_range      = "22"
  destination_address_prefix  = "*"
  resource_group_name         = azurerm_resource_group.staging.name
  network_security_group_name = azurerm_network_security_group.staging.name
}

resource "azurerm_network_interface" "staging" {
  name                = "nic-${local.name}"
  location            = azurerm_resource_group.staging.location
  resource_group_name = azurerm_resource_group.staging.name
  tags                = local.tags

  ip_configuration {
    name                          = "primary"
    subnet_id                     = azurerm_subnet.staging.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.staging.id
  }
}

resource "azurerm_network_interface_security_group_association" "staging" {
  network_interface_id      = azurerm_network_interface.staging.id
  network_security_group_id = azurerm_network_security_group.staging.id
}

resource "azurerm_linux_virtual_machine" "staging" {
  name                            = "vm-${local.name}"
  location                        = azurerm_resource_group.staging.location
  resource_group_name             = azurerm_resource_group.staging.name
  size                            = var.vm_size
  admin_username                  = local.admin_username
  disable_password_authentication = true
  network_interface_ids           = [azurerm_network_interface.staging.id]
  custom_data                     = filebase64("${path.module}/cloud-init.yaml")
  tags                            = local.tags

  identity {
    type = "SystemAssigned"
  }

  admin_ssh_key {
    username   = local.admin_username
    public_key = trimspace(var.admin_ssh_public_key)
  }

  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "Premium_LRS"
    disk_size_gb         = 64
  }

  source_image_reference {
    publisher = "Canonical"
    offer     = "ubuntu-24_04-lts"
    sku       = "server"
    version   = "latest"
  }

  depends_on = [azurerm_network_interface_security_group_association.staging]
}
