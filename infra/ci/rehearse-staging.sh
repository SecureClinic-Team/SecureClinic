#!/usr/bin/env bash
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
test -f backend/composer.lock
test -f frontend/package-lock.json

scratch=$(mktemp -d)
unset APP_KEY POSTGRES_ADMIN_PASSWORD POSTGRES_MIGRATION_PASSWORD POSTGRES_APP_PASSWORD
project="secureclinic-p10-$$-$RANDOM"
export APP_ENV=staging
export NGINX_BIND_IP=127.0.0.1
export NGINX_PORT="${P10_PORT:-18443}"
export APP_URL="https://127.0.0.1:$NGINX_PORT"
export TLS_CERT_FILE="$scratch/cert.pem"
export TLS_KEY_FILE="$scratch/key.pem"

compose=(docker compose -p "$project" --env-file "$scratch/.env" -f compose.yaml -f compose.tls.yaml)

cleanup() {
  local status=$?
  if [[ -f "$scratch/.env" ]]; then
    "${compose[@]}" down --volumes || status=1
  fi
  rm -f -- "$scratch/.env" "$TLS_CERT_FILE" "$TLS_KEY_FILE" || status=1
  rmdir -- "$scratch" || status=1
  exit "$status"
}
trap cleanup EXIT

env_script="$PWD/infra/ci/create-compose-env.sh"
(cd "$scratch" && bash "$env_script")
openssl req -x509 -newkey rsa:2048 -nodes -days 1 \
  -subj "/CN=127.0.0.1" -addext "subjectAltName=IP:127.0.0.1" \
  -keyout "$TLS_KEY_FILE" -out "$TLS_CERT_FILE" 2>/dev/null
# The Nginx container can read this one-day key in the private temp directory.
chmod 644 "$TLS_KEY_FILE"

"${compose[@]}" up -d --build --wait --wait-timeout 180
curl_args=(--fail --silent --show-error --max-time 15 --cacert "$TLS_CERT_FILE")
curl "${curl_args[@]}" "$APP_URL/" -o /dev/null
curl "${curl_args[@]}" "$APP_URL/api/health" |
  python3 -c 'import json, sys; assert json.load(sys.stdin)["status"] == "ok"'
"${compose[@]}" exec -T backend php artisan migrate:status --no-ansi

echo "Staging rehearsal passed for $(git rev-parse HEAD)."
