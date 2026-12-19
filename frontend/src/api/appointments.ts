// Les rendez-vous du patient connecté, avec l'API de Bachir (docs/api/contract.md).
//
//   GET    /appointments           -> { data: [ { id, doctor, specialty, starts_at, status } ] }
//   GET    /doctors                -> { data: [ { id, name, specialty } ] }
//   GET    /doctors/{id}/slots     -> { data: [ date ISO, ... ] }  (créneaux libres)
//   POST   /appointments           -> { doctor_id, starts_at }
//   DELETE /appointments/{id}      -> annule (refusé s'il reste moins de 24 h)
// Le patient n'est JAMAIS envoyé par le front : le serveur le connaît par le jeton.
// Les listes sont paginées : on demande la taille maximum (50) en une seule page.

import { request } from './client.ts'

export type Doctor = { id: number; name: string; specialty: string }

export type Appointment = {
  id: number
  doctor: string
  specialty: string
  startsAt: string // date et heure au format ISO
  status: 'planned' | 'cancelled'
}

// Ce que renvoie l'API (noms en snake_case).
type ApiAppointment = {
  id: number
  doctor: string
  specialty: string
  starts_at: string
  status: 'planned' | 'cancelled'
}

const HOUR = 60 * 60 * 1000

// Règle du projet : pas d'annulation à moins de 24 h du rendez-vous.
// Ce contrôle aide l'utilisateur. Le serveur le refait (réponse 422).
export function canCancel(appointment: Appointment, now = new Date()): boolean {
  const remaining = new Date(appointment.startsAt).getTime() - now.getTime()
  return appointment.status === 'planned' && remaining >= 24 * HOUR
}

export async function listAppointments(): Promise<Appointment[]> {
  const { data } = await request<{ data: ApiAppointment[] }>('/appointments?per_page=50')
  return data
    .map((a) => ({ id: a.id, doctor: a.doctor, specialty: a.specialty, startsAt: a.starts_at, status: a.status }))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

export async function listDoctors(): Promise<Doctor[]> {
  const { data } = await request<{ data: Doctor[] }>('/doctors?per_page=50')
  return data
}

export async function listSlots(doctorId: number): Promise<string[]> {
  const { data } = await request<{ data: string[] }>(`/doctors/${doctorId}/slots`)
  return data
}

export async function bookAppointment(doctorId: number, startsAt: string): Promise<void> {
  await request('/appointments', {
    method: 'POST',
    body: JSON.stringify({ doctor_id: doctorId, starts_at: startsAt }),
  })
}

export async function cancelAppointment(id: number): Promise<void> {
  await request(`/appointments/${id}`, { method: 'DELETE' })
}
