#!/usr/bin/env bash
set -euo pipefail
umask 077
set -o noclobber

app_key=$(openssl rand -base64 32)
{
  printf 'APP_KEY=base64:%s\n' "$app_key"
  for role in ADMIN MIGRATION APP; do
    password=$(openssl rand -hex 32)
    printf 'POSTGRES_%s_PASSWORD=%s\n' "$role" "$password"
  done
} > .env
