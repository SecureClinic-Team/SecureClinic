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
        Schema::table('users', function (Blueprint $table) {
            // Role field
            $table->string('role')->default('patient')->after('email');
            
            // Account lockout fields
            $table->unsignedInteger('failed_login_attempts')->default(0)->after('password');
            $table->timestamp('locked_until')->nullable()->after('failed_login_attempts');
            
            // MFA fields
            $table->string('mfa_secret')->nullable()->after('locked_until');
            $table->boolean('mfa_enabled')->default(false)->after('mfa_secret');
            
            // Index for performance
            $table->index('role');
            $table->index('locked_until');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role']);
            $table->dropIndex(['locked_until']);
            
            $table->dropColumn([
                'role',
                'failed_login_attempts',
                'locked_until',
                'mfa_secret',
                'mfa_enabled',
            ]);
        });
    }
};
