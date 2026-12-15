# SecureClinic Monitoring (P5)

## Current state

Prometheus is configured to scrape itself every 15 seconds. There is no application scrape target because the API and its metrics endpoint have not been implemented. Prometheus and Grafana are not currently part of the repository's runtime architecture; no Docker Compose file or service definition exists here.

The Grafana datasource is provisioned for a future Prometheus service reachable as `prometheus:9090` on a shared runtime network. It is configuration only and is not active until those services are deployed together.

## Monitoring goals

When the API exposes real telemetry, use it to monitor failed login attempts and HTTP 4xx/5xx responses. The API's metric names, labels, endpoint, and alert thresholds must be agreed with the application team before adding scrape targets, alert rules, or dashboards. No metric names or endpoint are assumed here.

## Files

- `prometheus/prometheus.yml` contains the Prometheus self-scrape configuration.
- `grafana/provisioning/datasources/prometheus.yml` defines the future Grafana datasource.

Runtime setup and integration validation remain pending until the application and its monitoring services are available.
