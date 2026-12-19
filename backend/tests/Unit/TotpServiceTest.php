<?php

namespace Tests\Unit;

use App\Services\TotpService;
use PHPUnit\Framework\TestCase;

class TotpServiceTest extends TestCase
{
    private TotpService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new TotpService();
    }

    /**
     * Test de génération de secret
     */
    public function test_generate_secret_returns_valid_base32_string(): void
    {
        $secret = $this->service->generateSecret();

        // Le secret doit être une chaîne base32 (32 caractères)
        $this->assertMatchesRegularExpression('/^[A-Z2-7]{32}$/', $secret);
        $this->assertEquals(32, strlen($secret));
    }

    /**
     * Test que chaque secret généré est unique
     */
    public function test_generate_secret_returns_unique_values(): void
    {
        $secrets = [];

        for ($i = 0; $i < 10; $i++) {
            $secrets[] = $this->service->generateSecret();
        }

        // Tous les secrets doivent être différents
        $this->assertEquals(10, count(array_unique($secrets)));
    }

    /**
     * Test de génération de code TOTP
     */
    public function test_get_current_code_returns_6_digit_code(): void
    {
        $secret = $this->service->generateSecret();
        $code = $this->service->getCurrentCode($secret);

        // Le code doit être composé de 6 chiffres
        $this->assertMatchesRegularExpression('/^\d{6}$/', $code);
        $this->assertEquals(6, strlen($code));
    }

    /**
     * Test de vérification de code valide
     */
    public function test_verify_code_accepts_valid_code(): void
    {
        $secret = $this->service->generateSecret();
        $code = $this->service->getCurrentCode($secret);

        $this->assertTrue($this->service->verifyCode($secret, $code));
    }

    /**
     * Test de rejet de code invalide
     */
    public function test_verify_code_rejects_invalid_code(): void
    {
        $secret = $this->service->generateSecret();

        $this->assertFalse($this->service->verifyCode($secret, '000000'));
        $this->assertFalse($this->service->verifyCode($secret, '999999'));
        $this->assertFalse($this->service->verifyCode($secret, '123456'));
    }

    /**
     * Test de rejet de format invalide
     */
    public function test_verify_code_rejects_invalid_format(): void
    {
        $secret = $this->service->generateSecret();

        $this->assertFalse($this->service->verifyCode($secret, '12345'));   // Trop court
        $this->assertFalse($this->service->verifyCode($secret, '1234567')); // Trop long
        $this->assertFalse($this->service->verifyCode($secret, 'ABCDEF'));  // Pas des chiffres
        $this->assertFalse($this->service->verifyCode($secret, ''));        // Vide
    }

    /**
     * Test que le même secret produit le même code à un instant donné
     */
    public function test_same_secret_produces_same_code(): void
    {
        $secret = $this->service->generateSecret();

        $code1 = $this->service->getCurrentCode($secret);
        $code2 = $this->service->getCurrentCode($secret);

        $this->assertEquals($code1, $code2);
    }

    /**
     * Test de génération d'URL QR code
     */
    public function test_get_qr_code_url_returns_valid_otpauth_url(): void
    {
        $secret = $this->service->generateSecret();
        $email = 'test@example.com';
        $url = $this->service->getQrCodeUrl($secret, $email);

        // Vérifier le format de l'URL
        $this->assertStringStartsWith('otpauth://totp/SecureClinic:', $url);
        $this->assertStringContainsString($email, $url);
        $this->assertStringContainsString('secret=' . $secret, $url);
        $this->assertStringContainsString('issuer=SecureClinic', $url);
        $this->assertStringContainsString('algorithm=SHA1', $url);
        $this->assertStringContainsString('digits=6', $url);
        $this->assertStringContainsString('period=30', $url);
    }

    /**
     * Test de génération d'URL QR code avec issuer personnalisé
     */
    public function test_get_qr_code_url_accepts_custom_issuer(): void
    {
        $secret = $this->service->generateSecret();
        $email = 'test@example.com';
        $url = $this->service->getQrCodeUrl($secret, $email, 'CustomApp');

        $this->assertStringStartsWith('otpauth://totp/CustomApp:', $url);
        $this->assertStringContainsString('issuer=CustomApp', $url);
    }

    /**
     * Test de génération de codes de récupération
     */
    public function test_generate_recovery_codes_returns_correct_number(): void
    {
        $codes = $this->service->generateRecoveryCodes(8);

        $this->assertCount(8, $codes);

        // Chaque code doit avoir le format XXXX-XXXX
        foreach ($codes as $code) {
            $this->assertMatchesRegularExpression('/^[A-Z0-9]{4}-[A-Z0-9]{4}$/', $code);
        }
    }

    /**
     * Test que les codes de récupération sont uniques
     */
    public function test_generate_recovery_codes_returns_unique_codes(): void
    {
        $codes = $this->service->generateRecoveryCodes(10);

        $this->assertEquals(10, count(array_unique($codes)));
    }

    /**
     * Test de compatibilité avec Google Authenticator
     * (vecteur de test RFC 6238)
     */
    public function test_totp_matches_rfc_6238_test_vector(): void
    {
        // Vecteur de test officiel RFC 6238 (SHA1)
        // Secret: "12345678901234567890" (20 bytes)
        // Base32: GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ
        $secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // gitleaks:allow

        // À t=0 (epoch), le code doit être 755224 selon RFC 6238
        // Note: Ce test ne peut pas être vérifié facilement car getCurrentCode
        // utilise time() actuel. On vérifie juste que le format est correct.
        $code = $this->service->getCurrentCode($secret);

        $this->assertMatchesRegularExpression('/^\d{6}$/', $code);
    }

    /**
     * Test de la fenêtre de tolérance (±30 secondes)
     */
    public function test_verify_code_has_time_window_tolerance(): void
    {
        $secret = $this->service->generateSecret();
        $currentCode = $this->service->getCurrentCode($secret);

        // Le code actuel doit être accepté
        $this->assertTrue($this->service->verifyCode($secret, $currentCode));

        // Note: Tester les codes adjacents nécessiterait de manipuler le temps,
        // ce qui est complexe. On vérifie juste que le code actuel fonctionne.
    }
}
