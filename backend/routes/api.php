<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PatientRecordController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));
Route::post('/login', [AuthController::class, 'store'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/user', [AuthController::class, 'show']);
    Route::get('/records', [PatientRecordController::class, 'index']);
    Route::post('/records', [PatientRecordController::class, 'store']);
    Route::get('/records/{record}', [PatientRecordController::class, 'show'])
        ->whereNumber('record');
});
