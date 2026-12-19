'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createMetricsRegistry, parseAccessEvent } = require('./server');

test('parses a syslog-wrapped Nginx HTTP response without retaining client data', () => {
  assert.deepEqual(
    parseAccessEvent('<190>Dec 16 12:00:00 nginx secureclinic: GET /api/records 404'),
    { method: 'GET', path: '/api/records', status: 404, statusClass: '4xx' },
  );
});

test('recognizes the existing invalid-login response at the edge', () => {
  assert.deepEqual(
    parseAccessEvent('<190>Dec 16 12:00:00 nginx secureclinic: POST /api/login 401'),
    { method: 'POST', path: '/api/login', status: 401, statusClass: '4xx' },
  );
});

test('recognizes the edge rate-limit response', () => {
  assert.deepEqual(
    parseAccessEvent('<190>Dec 16 12:00:00 nginx secureclinic: POST /api/login 429'),
    { method: 'POST', path: '/api/login', status: 429, statusClass: '4xx' },
  );
});

test('rejects messages that do not end in a valid HTTP response status', () => {
  assert.equal(parseAccessEvent('<190>Dec 16 12:00:00 nginx secureclinic: POST /api/login 000'), null);
  assert.equal(parseAccessEvent('container startup log'), null);
});

test('exports only bounded status counters and login security events', () => {
  const registry = createMetricsRegistry();
  assert.equal(registry.recordSyslogMessage('nginx secureclinic: POST /api/login 401'), true);
  assert.equal(registry.recordSyslogMessage('nginx secureclinic: POST /api/login 429'), true);
  assert.equal(registry.recordSyslogMessage('nginx secureclinic: GET /api/records 500'), true);
  assert.equal(registry.recordSyslogMessage('nginx secureclinic: GET / 200'), true);
  assert.equal(registry.recordSyslogMessage('nginx secureclinic: POST /api/login 422'), true);

  const metrics = registry.renderMetrics();
  assert.match(metrics, /secureclinic_http_responses_total\{status_class="2xx"\} 1/);
  assert.match(metrics, /secureclinic_http_responses_total\{status_class="4xx"\} 3/);
  assert.match(metrics, /secureclinic_http_responses_total\{status_class="5xx"\} 1/);
  assert.match(metrics, /secureclinic_login_failures_total 1/);
  assert.match(metrics, /secureclinic_login_rate_limited_total 1/);
  const samples = metrics.split('\n').filter((line) => line && !line.startsWith('#'));
  assert.doesNotMatch(samples.join('\n'), /api\/login|records|email|client/);
});

test('Nginx forwards only method, normalized URI and status to the exporter', () => {
  const nginxConfig = fs.readFileSync(
    path.resolve(__dirname, '../../frontend/docker/site.conf'),
    'utf8',
  );
  assert.match(nginxConfig, /access_log \/dev\/stdout secureclinic;/);
  assert.match(nginxConfig, /access_log syslog:server=nginx-metrics-exporter:5514/);
  assert.match(nginxConfig, /log_format secureclinic_metrics '\$request_method \$uri \$status';/);
  assert.doesNotMatch(nginxConfig, /log_format secureclinic_metrics[^;]*(?:remote_addr|remote_user|\$args|\$request_uri)/);
});
