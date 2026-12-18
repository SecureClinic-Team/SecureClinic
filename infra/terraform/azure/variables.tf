variable "location" {
  description = "Azure region confirmed for the trial subscription and VM size."
  type        = string
  nullable    = false

  validation {
    condition     = can(regex("^[a-z][a-z0-9]+$", var.location))
    error_message = "Use the Azure region code, for example westeurope."
  }
}

variable "admin_ssh_public_key" {
  description = "OpenSSH public key for the VM administrator."
  type        = string
  nullable    = false

  validation {
    condition     = can(regex("^(ssh-ed25519|ssh-rsa) [A-Za-z0-9+/=]+([ \t]+[^\r\n]+)?$", trimspace(var.admin_ssh_public_key)))
    error_message = "Supply the one-line contents of an OpenSSH .pub file."
  }
}

variable "admin_ssh_ipv4" {
  description = "Optional single trusted IPv4 address for interactive SSH. Omit to keep port 22 closed to the Internet."
  type        = string
  default     = null

  validation {
    condition = var.admin_ssh_ipv4 == null ? true : (
      can(cidrnetmask("${var.admin_ssh_ipv4}/32")) && var.admin_ssh_ipv4 != "0.0.0.0"
    )
    error_message = "Supply one IPv4 address without a CIDR suffix."
  }
}

variable "vm_size" {
  description = "One trial VM size. Larger sizes require an updated estimate."
  type        = string
  default     = "Standard_B2ats_v2"
  nullable    = false

  validation {
    condition     = contains(["Standard_B2ats_v2", "Standard_B2als_v2"], var.vm_size)
    error_message = "Use Standard_B2ats_v2 or the 4 GiB Standard_B2als_v2 if it fits the trial estimate."
  }
}

variable "dns_label" {
  description = "Optional Azure DNS label to reserve a cloudapp.azure.com hostname."
  type        = string
  default     = null

  validation {
    condition     = var.dns_label == null ? true : can(regex("^[a-z][a-z0-9-]{1,61}[a-z0-9]$", var.dns_label))
    error_message = "Use a 3 to 63 character DNS label starting with a letter and ending with a letter or digit."
  }
}

variable "enable_http" {
  description = "Allow public port 80 when HTTP-01 validation or an HTTP redirect is configured."
  type        = bool
  default     = false
  nullable    = false
}
