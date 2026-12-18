<?php

namespace App\Http\Controllers\Api\Concerns;

use Illuminate\Http\Request;

trait PaginatesApiResults
{
    /**
     * Enforce bounded pagination on list endpoints (OWASP API4 / ASVS V13.1).
     */
    protected function resolvePerPage(Request $request, int $default = 20, int $max = 50): int
    {
        $requested = $request->integer('per_page', $default);

        if ($requested < 1) {
            return $default;
        }

        return min($requested, $max);
    }
}
