<?php

use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DoctorController;
use App\Http\Controllers\Api\MedicalAccessLogController;
use App\Http\Controllers\Api\PatientController;
use App\Http\Controllers\Api\PatientRecordController;
use App\Http\Controllers\Api\PrescriptionController;
use App\Http\Controllers\Api\StaffAppointmentController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));
Route::post('/login', [AuthController::class, 'store'])->middleware('throttle:5,1');

Route::middleware(['auth:sanctum', 'throttle:60,1'])->group(function (): void {
    Route::get('/user', [AuthController::class, 'show']);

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
});
