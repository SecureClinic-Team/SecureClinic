<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('patient_records', function (Blueprint $table): void {
            $table->foreignId('doctor_id')
                ->nullable()
                ->after('user_id')
                ->constrained('users')
                ->nullOnDelete();

            // Widen title to text so Laravel encrypted cast values fit safely at rest.
            $table->text('title')->change();
            $table->index(['doctor_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::table('patient_records', function (Blueprint $table): void {
            $table->dropIndex(['doctor_id', 'user_id']);
            $table->dropConstrainedForeignId('doctor_id');
            $table->string('title', 150)->change();
        });
    }
};
