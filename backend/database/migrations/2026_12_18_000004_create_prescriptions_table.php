<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('prescriptions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('patient_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('issued_at');
            $table->text('medication');
            $table->text('instructions');
            $table->string('pdf_path', 255);
            $table->string('pdf_sha256', 64);
            $table->unsignedInteger('pdf_size');
            $table->timestamps();

            $table->index(['patient_id', 'issued_at']);
            $table->index(['doctor_id', 'issued_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prescriptions');
    }
};
