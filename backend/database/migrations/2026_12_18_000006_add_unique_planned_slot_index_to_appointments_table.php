<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Enforce single active booking per doctor/slot at the database level (anti-TOCTOU / API6).
        // Supported natively on PostgreSQL and SQLite 3.8+.
        DB::statement(
            "CREATE UNIQUE INDEX appointments_doctor_slot_planned_unique ON appointments (doctor_id, starts_at) WHERE status = 'planned'"
        );
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS appointments_doctor_slot_planned_unique');
    }
};
