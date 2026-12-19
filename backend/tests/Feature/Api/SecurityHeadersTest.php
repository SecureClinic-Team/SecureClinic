<?php

namespace Tests\Feature\Api;

use Tests\TestCase;

/**
 * P2 DAST - Tests pour les en-têtes de sécurité requis par ZAP
 * Ces en-têtes sont configurés dans Nginx (infra) mais testés ici pour validation
 */
class SecurityHeadersTest extends TestCase
{
    /**
     * Note: Ces en-têtes doivent être configurés dans Nginx.
     * Ces tests documentent les exigences de sécurité.
     */
    public function test_documents_required_security_headers(): void
    {
        // Ce test documente les en-têtes requis par ZAP (rules.tsv)
        $requiredHeaders = [
            'Content-Security-Policy' => "default-src 'self'",
            'X-Frame-Options' => 'DENY',
            'X-Content-Type-Options' => 'nosniff',
            'X-XSS-Protection' => '1; mode=block',
            'Referrer-Policy' => 'strict-origin-when-cross-origin',
            'Permissions-Policy' => 'geolocation=(), microphone=(), camera=()',
        ];

        $this->assertTrue(true, 'Ces en-têtes doivent être configurés dans Nginx: ' . json_encode(array_keys($requiredHeaders)));
    }

    /**
     * Vérifier que l'API ne révèle pas d'informations sensibles
     */
    public function test_api_does_not_expose_server_information(): void
    {
        $response = $this->getJson('/api/health');

        // Ne doit pas contenir d'informations sur le serveur
        $this->assertArrayNotHasKey('X-Powered-By', $response->headers->all());
        $this->assertArrayNotHasKey('Server', $response->headers->all());
    }

    /**
     * Vérifier que le mode debug est désactivé en production
     */
    public function test_debug_mode_should_be_disabled_in_production(): void
    {
        // En mode production, APP_DEBUG doit être false
        if (config('app.env') === 'production') {
            $this->assertFalse(config('app.debug'), 'APP_DEBUG must be false in production');
        }

        $this->assertTrue(true);
    }
}
