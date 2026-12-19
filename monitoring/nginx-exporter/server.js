'use strict';

const dgram = require('node:dgram');
const http = require('node:http');

const SYSLOG_PORT = Number(process.env.SYSLOG_PORT || 5514);
const METRICS_PORT = Number(process.env.METRICS_PORT || 9102);
const methods = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
const statusClasses = ['1xx', '2xx', '3xx', '4xx', '5xx'];

function parseAccessEvent(message) {
  const match = message.match(/(?:^|\s)([A-Z]+)\s+(\S+)\s+([1-5]\d{2})\s*$/);
  if (!match) return null;

  const method = methods.has(match[1]) ? match[1] : 'OTHER';
  const path = match[2];
  const status = Number(match[3]);
  return { method, path, status, statusClass: `${Math.floor(status / 100)}xx` };
}

function createMetricsRegistry() {
  const counters = new Map(statusClasses.map((statusClass) => [statusClass, 0]));
  let loginFailures = 0;
  let loginRateLimited = 0;

  function recordSyslogMessage(message) {
    const event = parseAccessEvent(message);
    if (!event) return false;

    counters.set(event.statusClass, (counters.get(event.statusClass) || 0) + 1);
    if (event.method === 'POST' && event.path === '/api/login' && event.status === 401) {
      loginFailures += 1;
    }
    if (event.method === 'POST' && event.path === '/api/login' && event.status === 429) {
      loginRateLimited += 1;
    }
    return true;
  }

  function renderMetrics() {
    const lines = [
      '# HELP secureclinic_http_responses_total HTTP responses observed at the Nginx edge.',
      '# TYPE secureclinic_http_responses_total counter',
    ];
    for (const statusClass of statusClasses) {
      lines.push(`secureclinic_http_responses_total{status_class="${statusClass}"} ${counters.get(statusClass)}`);
    }
    lines.push(
      '# HELP secureclinic_login_failures_total POST /api/login responses rejected with HTTP 401.',
      '# TYPE secureclinic_login_failures_total counter',
      `secureclinic_login_failures_total ${loginFailures}`,
      '# HELP secureclinic_login_rate_limited_total POST /api/login responses rejected with HTTP 429.',
      '# TYPE secureclinic_login_rate_limited_total counter',
      `secureclinic_login_rate_limited_total ${loginRateLimited}`,
    );
    return `${lines.join('\n')}\n`;
  }

  return { recordSyslogMessage, renderMetrics };
}

function startExporter() {
  const registry = createMetricsRegistry();
  const metricsServer = http.createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/healthz') {
      response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('ok\n');
      return;
    }
    if (request.method === 'GET' && request.url === '/metrics') {
      response.writeHead(200, { 'content-type': 'text/plain; version=0.0.4; charset=utf-8' });
      response.end(registry.renderMetrics());
      return;
    }
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('not found\n');
  });

  const syslogServer = dgram.createSocket('udp4');
  syslogServer.on('message', (message) => registry.recordSyslogMessage(message.toString('utf8')));
  syslogServer.bind(SYSLOG_PORT, '0.0.0.0');
  metricsServer.listen(METRICS_PORT, '0.0.0.0');
}

if (require.main === module) startExporter();

module.exports = { createMetricsRegistry, parseAccessEvent };
