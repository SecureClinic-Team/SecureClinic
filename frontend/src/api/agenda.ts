// Les rendez-vous vus par le médecin (les siens) et par la secrétaire (tous),
// avec l'API de Bachir.
//
//   GET    /agenda                    -> médecin : ses rendez-vous
//   GET    /staff/appointments        -> secrétaire : tous les rendez-vous
//   DELETE /staff/appointments/{id}   -> secrétaire : annule un rendez-vous
// Chaque rendez-vous : { id, patient, doctor, starts_at, status }.
// Le serveur choisit ce que chacun voit selon son rôle.

import { request } from './client.ts'

export type StaffAppointment = {
  id: number
  patient: string
  doctor: string
  startsAt: string // date et heure ISO
  status: 'planned' | 'cancelled'
}

// Ce que renvoie l'API (noms en snake_case).
type ApiStaffAppointment = {
  id: number
  patient: string
  doctor: string
  starts_at: string
  status: 'planned' | 'cancelled'
}

// Le statut affiché : Annulé, Passé ou À venir.
export function statusOf(appointment: StaffAppointment): string {
  if (appointment.status === 'cancelled') return 'Annulé'
  return new Date(appointment.startsAt) < new Date() ? 'Passé' : 'À venir'
}

async function listFrom(path: string): Promise<StaffAppointment[]> {
  const { data } = await request<{ data: ApiStaffAppointment[] }>(`${path}?per_page=50`)
  return data
    .map((a) => ({ id: a.id, patient: a.patient, doctor: a.doctor, startsAt: a.starts_at, status: a.status }))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

export function listDoctorAgenda(): Promise<StaffAppointment[]> {
  return listFrom('/agenda')
}

export function listAllAppointments(): Promise<StaffAppointment[]> {
  return listFrom('/staff/appointments')
}

export async function cancelAnyAppointment(id: number): Promise<void> {
  await request(`/staff/appointments/${id}`, { method: 'DELETE' })
}
