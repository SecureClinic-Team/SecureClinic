<?php

namespace App\Services;

use App\Models\Prescription;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PrescriptionPdfStorage
{
    public const DISK = 'local';

    public const DIRECTORY = 'prescriptions';

    public const MAX_BYTES = 5242880; // 5 MiB

    private const PDF_MAGIC_HEADER = '%PDF-';

    private const PDF_EOF_MARKER = '%%EOF';

    /**
     * Reject PDFs embedding executable or active payloads (ASVS V12.2 / XSS & RCE defense-in-depth).
     */
    private const DANGEROUS_PDF_TOKENS = '/(?:\/JavaScript|\/JS\b|\/OpenAction|\/AA\b|\/Launch|\/EmbeddedFile|\/RichMedia|\/XFA)/i';

    /**
     * Validate PDF structure, reject active content, encrypt bytes at rest, and store under a random UUID.
     *
     * @return array{path: string, sha256: string, size: int}
     */
    public function validateAndStore(UploadedFile $file): array
    {
        $realPath = $file->getRealPath();

        if ($realPath === false || ! is_readable($realPath)) {
            throw ValidationException::withMessages([
                'pdf' => ['Le fichier PDF est illisible.'],
            ]);
        }

        $size = filesize($realPath);
        if ($size === false || $size <= 0 || $size > self::MAX_BYTES) {
            throw ValidationException::withMessages([
                'pdf' => ['Le fichier PDF doit peser au maximum 5 Mo.'],
            ]);
        }

        $rawBytes = file_get_contents($realPath);
        if ($rawBytes === false) {
            throw ValidationException::withMessages([
                'pdf' => ['Impossible de lire le fichier PDF.'],
            ]);
        }

        if (! str_starts_with($rawBytes, self::PDF_MAGIC_HEADER) || ! str_contains($rawBytes, self::PDF_EOF_MARKER)) {
            throw ValidationException::withMessages([
                'pdf' => ['Le fichier fourni n\'est pas un document PDF valide.'],
            ]);
        }

        if (preg_match(self::DANGEROUS_PDF_TOKENS, $rawBytes) === 1) {
            throw ValidationException::withMessages([
                'pdf' => ['Le document PDF contient du contenu actif interdit.'],
            ]);
        }

        $sha256 = hash('sha256', $rawBytes);
        $encryptedPayload = Crypt::encryptString($rawBytes);

        $storedPath = self::DIRECTORY.'/'.Str::uuid()->toString().'.pdf.enc';
        $written = Storage::disk(self::DISK)->put($storedPath, $encryptedPayload);

        if (! $written) {
            throw ValidationException::withMessages([
                'pdf' => ['Échec du stockage sécurisé du PDF.'],
            ]);
        }

        return [
            'path' => $storedPath,
            'sha256' => $sha256,
            'size' => $size,
        ];
    }

    public function download(Prescription $prescription): StreamedResponse
    {
        $disk = Storage::disk(self::DISK);
        abort_unless($disk->exists($prescription->pdf_path), 404);

        $ciphertext = $disk->get($prescription->pdf_path);
        abort_unless(is_string($ciphertext) && $ciphertext !== '', 404);

        try {
            $plaintext = Crypt::decryptString($ciphertext);
        } catch (DecryptException) {
            abort(500);
        }

        // Verify stored SHA-256 digest before serving bytes (OWASP A08 / ASVS V6 & V12).
        abort_unless(hash_equals($prescription->pdf_sha256, hash('sha256', $plaintext)), 500);

        return response()->streamDownload(
            static function () use ($plaintext): void {
                echo $plaintext;
            },
            sprintf('ordonnance-%d.pdf', $prescription->id),
            [
                'Content-Type' => 'application/pdf',
                'Content-Length' => (string) strlen($plaintext),
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store, max-age=0',
            ],
        );
    }
}
