<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            
            // User who performed the action (nullable for unauthenticated actions)
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('set null');
            
            // Event type
            $table->string('event_type')->index();
            
            // Polymorphic relation to auditable entity
            $table->nullableMorphs('auditable');
            
            // Description of what happened
            $table->text('description')->nullable();
            
            // Old and new values (JSON)
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            
            // Request context
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->text('url')->nullable();
            $table->string('http_method', 10)->nullable();
            
            // Severity and status
            $table->enum('severity', ['info', 'warning', 'critical'])->default('info');
            $table->enum('status', ['success', 'failed'])->default('success');
            
            // Timestamp (append-only, no updated_at)
            $table->timestamp('created_at')->useCurrent();
            
            // Indexes for performance
            $table->index('created_at');
            $table->index(['user_id', 'event_type']);
            $table->index('severity');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
