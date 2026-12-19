<?php

use App\Http\Controllers\Api\AdminIndicatorController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DoctorController;
use App\Http\Controllers\Api\MedicalAccessLogController;
use App\Http\Controllers\Api\MfaController;
use App\Http\Controllers\Api\PasswordController;
use App\Http\Controllers\Api\PatientController;
use App\Http\Controllers\Api\PatientRecordController;
use App\Http\Controllers\Api\PrescriptionController;
use App\Http\Controllers\Api\RegisterController;
use App\Http\Controllers\Api\StaffAppointmentController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

// Authentification (rate limited pour éviter les abus)
Route::post('/register', [RegisterController::class, 'register'])->middleware('throttle:3,1');
Route::post('/login', [AuthController::class, 'store'])->middleware('throttle:5,1');
Route::post('/logout', [AuthController::class, 'destroy'])->middleware(['auth:sanctum', 'throttle:10,1']);

// Activation du MFA : accessible avec un jeton complet OU avec le jeton limité
// remis au personnel dont le MFA n'est pas encore activé (voir AuthController).
Route::middleware(['auth:sanctum', 'throttle:60,1'])->group(function (): void {
    Route::post('/mfa/setup', [MfaController::class, 'setup']);
    Route::post('/mfa/enable', [MfaController::class, 'enable'])->middleware('throttle:10,1');
});

// Tout le reste exige un jeton complet : le jeton limité y est refusé (403).
Route::middleware(['auth:sanctum', 'throttle:60,1', 'full.token'])->group(function (): void {
    Route::get('/user', [AuthController::class, 'show']);
    Route::post('/user/change-password', [PasswordController::class, 'update'])
        ->middleware('throttle:5,1,change-password');

    // MFA
    Route::get('/mfa/status', [MfaController::class, 'status']);
    Route::post('/mfa/disable', [MfaController::class, 'disable']);

    // Médecins et créneaux disponibles
    Route::get('/doctors', [DoctorController::class, 'index']);
    Route::get('/doctors/{doctor}/slots', [DoctorController::class, 'slots'])
        ->whereNumber('doctor');

    // Rendez-vous patient
    Route::get('/appointments', [AppointmentController::class, 'index']);
    Route::post('/appointments', [AppointmentController::class, 'store'])
        ->middleware('throttle:20,1');
    Route::delete('/appointments/{appointment}', [AppointmentController::class, 'destroy'])
        ->whereNumber('appointment');

    // Agenda médecin et gestion secrétaire
    Route::get('/agenda', [StaffAppointmentController::class, 'agenda']);
    Route::get('/staff/appointments', [StaffAppointmentController::class, 'index']);
    Route::delete('/staff/appointments/{appointment}', [StaffAppointmentController::class, 'destroy'])
        ->whereNumber('appointment');

    // Dossiers médicaux du patient connecté
    Route::get('/records', [PatientRecordController::class, 'index']);
    Route::post('/records', [PatientRecordController::class, 'store'])
        ->middleware('throttle:20,1');
    Route::get('/records/{record}', [PatientRecordController::class, 'show'])
        ->whereNumber('record');

    // Patients, dossiers médicaux et ordonnances côté personnel soignant
    Route::get('/patients', [PatientController::class, 'index']);
    Route::get('/patients/{patient}/records', [PatientController::class, 'records'])
        ->whereNumber('patient');
    Route::post('/patients/{patient}/records', [PatientController::class, 'storeRecord'])
        ->middleware('throttle:20,1')
        ->whereNumber('patient');
    Route::get('/patients/{patient}/prescriptions', [PrescriptionController::class, 'forPatient'])
        ->whereNumber('patient');
    Route::post('/patients/{patient}/prescriptions', [PrescriptionController::class, 'store'])
        ->middleware('throttle:20,1')
        ->whereNumber('patient');

    // Ordonnances et téléchargement PDF privé
    Route::get('/prescriptions', [PrescriptionController::class, 'index']);
    Route::get('/prescriptions/{prescription}/pdf', [PrescriptionController::class, 'downloadPdf'])
        ->whereNumber('prescription');

    // Journal d'accès médical (lecture seule, réservé à l'administrateur)
    Route::get('/medical-access-logs', [MedicalAccessLogController::class, 'index']);
    
    // Administration (réservé au rôle 'admin')
    Route::prefix('admin')->group(function (): void {
        Route::get('/indicators', [AdminIndicatorController::class, 'index']);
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
