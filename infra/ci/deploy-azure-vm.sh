#!/usr/bin/env bash
set -euo pipefail
umask 077

[[ "$STAGING_SHA" =~ ^[0-9a-f]{40}$ ]]
[[ "$STAGING_HOST" =~ ^[a-z0-9-]+\.northcentralus\.cloudapp\.azure\.com$ ]]
[[ "$STAGING_REGISTRY" =~ ^[a-z0-9]+\.azurecr\.io$ ]]
[[ "$STAGING_TENANT" =~ ^[a-f0-9-]{36}$ ]]

for reference in "$STAGING_NGINX_IMAGE" "$STAGING_BACKEND_IMAGE" "$STAGING_POSTGRES_IMAGE" "$STAGING_EXPORTER_IMAGE"; do
  [[ "$reference" == "$STAGING_REGISTRY/"* ]]
  [[ "$reference" =~ @sha256:[0-9a-f]{64}$ ]]
done

root=/opt/secureclinic
install -d -m 0700 "$root" "$root/releases" "$root/tls"
exec 9>"$root/deploy.lock"
flock -w 90 9
cloud-init status --wait

scratch=$(mktemp -d "$root/.delivery.XXXXXXXX")
trap 'rm -f -- "$scratch/.env" "$scratch/config.json"; rm -rf -- "$scratch/source"; rmdir -- "$scratch"' EXIT
release="$root/releases/$STAGING_SHA"
if [[ ! -d "$release" ]]; then
  mkdir "$scratch/source"
  curl --fail --silent --show-error --location --proto '=https' --max-time 90 \
    "https://codeload.github.com/SecureClinic-Team/SecureClinic/tar.gz/$STAGING_SHA" |
    tar -xz -C "$scratch/source" --strip-components=1
  mv -- "$scratch/source" "$release"
fi

if [[ ! -f "$root/.env" ]]; then
  (cd "$scratch" && bash "$release/infra/ci/create-compose-env.sh")
  mv -- "$scratch/.env" "$root/.env"
fi

certbot certonly --standalone --non-interactive --agree-tos \
  --register-unsafely-without-email --keep-until-expiring -d "$STAGING_HOST"
install -m 0444 "/etc/letsencrypt/live/$STAGING_HOST/fullchain.pem" "$root/tls/fullchain.pem"
install -o 101 -g 101 -m 0400 "/etc/letsencrypt/live/$STAGING_HOST/privkey.pem" "$root/tls/privkey.pem"

export DOCKER_CONFIG="$scratch"
curl --fail --silent --show-error --max-time 15 --noproxy '*' -H 'Metadata: true' \
  'http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https%3A%2F%2Fmanagement.azure.com%2F' |
  jq -er '"grant_type=access_token&service=" + ($registry | @uri) + "&tenant=" + ($tenant | @uri) + "&access_token=" + (.access_token | @uri)' \
    --arg registry "$STAGING_REGISTRY" --arg tenant "$STAGING_TENANT" |
  curl --fail --silent --show-error --max-time 20 \
    -H 'Content-Type: application/x-www-form-urlencoded' --data-binary @- \
    "https://$STAGING_REGISTRY/oauth2/exchange" |
  jq -er '.refresh_token' |
  docker login "$STAGING_REGISTRY" --username 00000000-0000-0000-0000-000000000000 --password-stdin

export APP_ENV=staging NGINX_BIND_IP=0.0.0.0 NGINX_PORT=443
export APP_URL="https://$STAGING_HOST"
export TLS_CERT_FILE="$root/tls/fullchain.pem" TLS_KEY_FILE="$root/tls/privkey.pem"
cd "$release"
compose=(docker compose --project-name secureclinic-staging --env-file "$root/.env"
  -f compose.yaml -f compose.tls.yaml -f compose.images.yaml)
"${compose[@]}" pull
"${compose[@]}" up -d --no-build --wait --wait-timeout 180
"${compose[@]}" up -d --no-deps --no-build --force-recreate --wait --wait-timeout 90 nginx
curl --fail --silent --show-error --max-time 20 --resolve "$STAGING_HOST:443:127.0.0.1" "$APP_URL/" -o /dev/null
curl --fail --silent --show-error --max-time 20 --resolve "$STAGING_HOST:443:127.0.0.1" "$APP_URL/api/health" |
  jq -e '.status == "ok"' >/dev/null

printf 'SECURECLINIC_DEPLOYED=%s\n' "$STAGING_SHA"
