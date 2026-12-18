<?php

use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MfaController;
use App\Http\Controllers\Api\PatientRecordController;
use App\Http\Controllers\Api\RegisterController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

// Authentification (rate limited pour éviter les abus)
Route::post('/register', [RegisterController::class, 'register'])->middleware('throttle:3,1');
Route::post('/login', [AuthController::class, 'store'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/user', [AuthController::class, 'show']);
    
    // MFA
    Route::get('/mfa/status', [MfaController::class, 'status']);
    Route::post('/mfa/setup', [MfaController::class, 'setup']);
    Route::post('/mfa/enable', [MfaController::class, 'enable']);
    Route::post('/mfa/disable', [MfaController::class, 'disable']);
    
    // Patient records
    Route::get('/records', [PatientRecordController::class, 'index']);
    Route::post('/records', [PatientRecordController::class, 'store']);
    Route::get('/records/{record}', [PatientRecordController::class, 'show'])
        ->whereNumber('record');
    
    // Administration (réservé au rôle 'admin')
    Route::prefix('admin')->group(function (): void {
        Route::get('/users', [AdminUserController::class, 'index']);
        Route::post('/users', [AdminUserController::class, 'store']);
        Route::get('/users/{user}', [AdminUserController::class, 'show']);
        Route::patch('/users/{user}', [AdminUserController::class, 'update']);
        Route::delete('/users/{user}', [AdminUserController::class, 'destroy']);
        Route::post('/users/{user}/unlock', [AdminUserController::class, 'unlock']);
        Route::post('/users/{user}/force-mfa', [AdminUserController::class, 'forceMfa']);
        Route::post('/users/{user}/reset-password', [AdminUserController::class, 'resetPassword']);
    });
});
