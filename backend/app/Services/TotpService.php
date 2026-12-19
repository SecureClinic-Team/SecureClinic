<?php

namespace App\Services;

use Exception;

/**
 * TOTP (Time-Based One-Time Password) Service
 * Implements RFC 6238 for two-factor authentication
 */
class TotpService
{
    /**
     * Time step in seconds (30 seconds per RFC 6238)
     */
    private const TIME_STEP = 30;

    /**
     * Code length (6 digits)
     */
    private const CODE_LENGTH = 6;

    /**
     * Hash algorithm (SHA1 per RFC 6238)
     */
    private const HASH_ALGO = 'sha1';

    /**
     * Time window tolerance (±1 step = ±30 seconds)
     */
    private const WINDOW = 1;

    /**
     * Generate a random secret (160 bits = 32 characters in base32)
     */
    public function generateSecret(): string
    {
        $bytes = random_bytes(20); // 160 bits
        return $this->base32Encode($bytes);
    }

    /**
     * Get the current TOTP code for a given secret
     */
    public function getCurrentCode(string $secret): string
    {
        $timeCounter = $this->getTimeCounter();
        return $this->generateCode($secret, $timeCounter);
    }

    /**
     * Verify a TOTP code with time window tolerance
     */
    public function verifyCode(string $secret, string $code): bool
    {
        // Reject invalid format
        if (!preg_match('/^\d{6}$/', $code)) {
            return false;
        }

        $timeCounter = $this->getTimeCounter();

        // Check current time window and ± WINDOW steps
        for ($i = -self::WINDOW; $i <= self::WINDOW; $i++) {
            $testCode = $this->generateCode($secret, $timeCounter + $i);
            if (hash_equals($testCode, $code)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Generate QR code URL for authenticator apps
     */
    public function getQrCodeUrl(string $secret, string $email, string $issuer = 'SecureClinic'): string
    {
        $params = http_build_query([
            'secret' => $secret,
            'issuer' => $issuer,
            'algorithm' => 'SHA1',
            'digits' => self::CODE_LENGTH,
            'period' => self::TIME_STEP,
        ]);

        return sprintf(
            'otpauth://totp/%s:%s?%s',
            rawurlencode($issuer),
            $email, // Don't double-encode email
            $params
        );
    }

    /**
     * Generate recovery codes (8 codes in XXXX-XXXX format)
     */
    public function generateRecoveryCodes(int $count = 8): array
    {
        $codes = [];
        for ($i = 0; $i < $count; $i++) {
            $part1 = strtoupper(bin2hex(random_bytes(2))); // 4 chars
            $part2 = strtoupper(bin2hex(random_bytes(2))); // 4 chars
            $codes[] = $part1 . '-' . $part2;
        }
        return $codes;
    }

    /**
     * Generate TOTP code according to RFC 6238
     */
    private function generateCode(string $secret, int $timeCounter): string
    {
        $secretKey = $this->base32Decode($secret);
        $time = pack('N*', 0) . pack('N*', $timeCounter);
        
        $hash = hash_hmac(self::HASH_ALGO, $time, $secretKey, true);
        
        $offset = ord($hash[strlen($hash) - 1]) & 0x0F;
        
        $truncatedHash = substr($hash, $offset, 4);
        $value = unpack('N', $truncatedHash)[1];
        $value = $value & 0x7FFFFFFF;
        
        $code = $value % (10 ** self::CODE_LENGTH);
        
        return str_pad((string) $code, self::CODE_LENGTH, '0', STR_PAD_LEFT);
    }

    /**
     * Get current time counter (Unix timestamp / 30)
     */
    private function getTimeCounter(?int $timestamp = null): int
    {
        $timestamp = $timestamp ?? time();
        return (int) floor($timestamp / self::TIME_STEP);
    }

    /**
     * Encode to Base32
     */
    private function base32Encode(string $data): string
    {
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $output = '';
        $v = 0;
        $vbits = 0;

        for ($i = 0, $j = strlen($data); $i < $j; $i++) {
            $v = ($v << 8) | ord($data[$i]);
            $vbits += 8;

            while ($vbits >= 5) {
                $vbits -= 5;
                $output .= $alphabet[($v >> $vbits) & 31];
            }
        }

        if ($vbits > 0) {
            $output .= $alphabet[($v << (5 - $vbits)) & 31];
        }

        return $output;
    }

    /**
     * Decode from Base32
     */
    private function base32Decode(string $data): string
    {
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $output = '';
        $v = 0;
        $vbits = 0;

        for ($i = 0, $j = strlen($data); $i < $j; $i++) {
            $v = ($v << 5) | strpos($alphabet, $data[$i]);
            $vbits += 5;

            if ($vbits >= 8) {
                $vbits -= 8;
                $output .= chr(($v >> $vbits) & 255);
            }
        }

        return $output;
    }
}
