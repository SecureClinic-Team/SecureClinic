<?php

namespace App\Services;

use App\Models\Prescription;
use Illuminate\Http\UploadedFile;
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

    /**
     * Validate PDF magic bytes and size, then store with a random UUID name on the private disk.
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

        $header = file_get_contents($realPath, false, null, 0, strlen(self::PDF_MAGIC_HEADER));
        if ($header !== self::PDF_MAGIC_HEADER) {
            throw ValidationException::withMessages([
                'pdf' => ['Le fichier fourni n\'est pas un document PDF valide.'],
            ]);
        }

        $sha256 = hash_file('sha256', $realPath);
        if ($sha256 === false) {
            throw ValidationException::withMessages([
                'pdf' => ['Impossible de vérifier l\'empreinte du fichier PDF.'],
            ]);
        }

        $filename = Str::uuid()->toString().'.pdf';
        $storedPath = Storage::disk(self::DISK)->putFileAs(self::DIRECTORY, $file, $filename);

        if ($storedPath === false) {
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

        return $disk->download(
            $prescription->pdf_path,
            sprintf('ordonnance-%d.pdf', $prescription->id),
            [
                'Content-Type' => 'application/pdf',
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store, max-age=0',
            ],
        );
    }
}
