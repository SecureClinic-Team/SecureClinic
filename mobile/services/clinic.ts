import { request } from '@/services/api';
import type { ApiCollection, Appointment, Doctor, PatientRecord } from '@/types/api';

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
