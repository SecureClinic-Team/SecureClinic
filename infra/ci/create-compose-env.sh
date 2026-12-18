#!/usr/bin/env bash
set -euo pipefail
umask 077
set -o noclobber

app_key=$(openssl rand -base64 32)
grafana_admin_password=${GRAFANA_ADMIN_PASSWORD:-}
if [[ -z "$grafana_admin_password" ]]; then
  grafana_admin_password=$(openssl rand -hex 32)
fi
{
  printf 'APP_KEY=base64:%s\n' "$app_key"
  for role in ADMIN MIGRATION APP; do
    password=$(openssl rand -hex 32)
    printf 'POSTGRES_%s_PASSWORD=%s\n' "$role" "$password"
  done
  printf 'GRAFANA_ADMIN_PASSWORD=%s\n' "$grafana_admin_password"
} > .env
