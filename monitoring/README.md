# SecureClinic Monitoring (P5)

## Services and event flow

`compose.yaml` defines Prometheus, Grafana, Alertmanager and `nginx-metrics-exporter`. The Nginx service sends a separate syslog access stream to the exporter over the internal `app` network. The stream contains only the HTTP method, normalized URI and status; the existing stdout access log remains unchanged. The metrics exporter does not use client addresses, user identifiers, request paths or query strings as metric labels.

The exporter accepts events on UDP 5514 and exposes Prometheus metrics on TCP 9102. It counts HTTP status classes, 401 responses to `POST /api/login`, and 429 responses to that endpoint. It stores counters in memory; Prometheus records their time series. The exporter has a health check and Nginx waits for it before starting so the syslog destination is resolvable.

Prometheus, Grafana and Alertmanager are published only on loopback by default. Grafana requires a separate `GRAFANA_ADMIN_PASSWORD` from `.env`. Prometheus and Grafana use the internal `monitoring` network; only the exporter bridges that network to `app`.

## Backend metrics boundary

The backend has no `/metrics` endpoint. Its current login route returns HTTP 401 for invalid credentials, so the configured edge observation can count rejected login responses without changing Bachir’s code. These are Nginx-observed metrics, not application-exported metrics. If application-level counters are preferred, coordinate with Bachir on a private or access-controlled Prometheus endpoint and stable counters for rejected login attempts and HTTP responses. Do not expose credentials, usernames, client IPs, request paths or query strings as metric labels.

## Dashboards and alerts

- `prometheus/prometheus.yml` scrapes Prometheus and the edge exporter every 15 seconds.
- `prometheus/alerts.yml` defines alerts for repeated failed logins, rate-limited logins, HTTP 4xx/5xx activity and exporter availability.
- `grafana/provisioning/` provisions the Prometheus datasource and dashboard provider.
- `grafana/dashboards/secureclinic-security.json` displays HTTP status classes, login failures, rate limiting and scrape availability.
- `alertmanager/alertmanager.yml` groups alert state for its local UI. No email, chat or external webhook delivery is configured.

The configuration is statically checked, but no monitoring container has been started. Live event collection, dashboard rendering and alert firing have not yet been demonstrated.

## Local configuration and demonstration

Copy `.env.example` to `.env` and supply independent values for the PostgreSQL roles and `GRAFANA_ADMIN_PASSWORD`, or use `bash infra/ci/create-compose-env.sh` to generate a protected local `.env`. Do not commit `.env`.

After authorization to start containers, demonstrate the stack with `docker compose up --build`, then open Grafana at `http://127.0.0.1:3000`, Prometheus at `http://127.0.0.1:9090`, and Alertmanager at `http://127.0.0.1:9093`. Send a real invalid login to `POST /api/login`, a request that returns 404, and a controlled request that returns 5xx; verify the counters and alert rules in Prometheus and Grafana. Those runtime steps have not yet been executed.