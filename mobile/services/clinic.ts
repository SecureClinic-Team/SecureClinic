import { apiUrl, request } from '@/services/api';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import type { ApiCollection, Appointment, Doctor, PatientRecord, Prescription } from '@/types/api';
import { ApiError } from '@/utils/errors';

export async function getAppointments(token: string) {
  const result = await request<ApiCollection<Appointment>>('/appointments?page=1&per_page=50', { token });
  return result.data;
}

export async function getDoctors(token: string) {
  const result = await request<ApiCollection<Doctor>>('/doctors?page=1&per_page=50', { token });
  return result.data;
}

export async function getDoctorSlots(token: string, doctorId: number) {
  const result = await request<{ data: string[] }>(`/doctors/${doctorId}/slots`, { token });
  return result.data;
}

export async function bookAppointment(token: string, doctorId: number, startsAt: string) {
  const result = await request<{ data: Appointment }>('/appointments', {
    method: 'POST',
    token,
    body: { doctor_id: doctorId, starts_at: startsAt },
  });
  return result.data;
}

export async function getPatientRecords(token: string) {
  const result = await request<ApiCollection<PatientRecord>>('/records?page=1&per_page=50', { token });
  return result.data;
}

export async function cancelAppointment(token: string, appointmentId: number) {
  return request<{ data: Appointment }>(`/appointments/${appointmentId}`, { method: 'DELETE', token });
}

export async function getPrescriptions(token: string) {
  const result = await request<ApiCollection<Prescription>>('/prescriptions?page=1&per_page=50', { token });
  return result.data;
}

export async function sharePrescriptionPdf(token: string, prescriptionId: number) {
  const directory = FileSystem.cacheDirectory;
  if (!directory) throw new Error('Le stockage temporaire est indisponible sur cet appareil.');
  if (!(await Sharing.isAvailableAsync())) throw new Error('Le partage de fichiers PDF est indisponible sur cet appareil.');

  const fileUri = `${directory}secureclinic-prescription-${prescriptionId}.pdf`;
  try {
    const result = await FileSystem.downloadAsync(
      apiUrl(`/prescriptions/${prescriptionId}/pdf`),
      fileUri,
      { headers: { Accept: 'application/pdf', Authorization: `Bearer ${token}` } },
    );
    if (result.status !== 200) {
      throw new ApiError(result.status);
    }
    await Sharing.shareAsync(result.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Ordonnance SecureClinic',
      UTI: 'com.adobe.pdf',
    });
  } finally {
    await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => undefined);
  }
}
