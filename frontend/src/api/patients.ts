// Les patients vus par le médecin et la secrétaire, avec l'API de Bachir.
//
//   GET  /patients                -> médecin : SES patients ; secrétaire : tous (sans données médicales)
//   GET  /patients/{id}/records   -> médecin traitant seulement : le dossier du patient
//   POST /patients/{id}/records   -> médecin traitant seulement : { title, details }
// Le serveur refuse le dossier à la secrétaire et à un médecin qui ne suit pas ce patient.

import { request } from './client.ts'
import type { MedicalRecord } from './records.ts'

export type Patient = { id: number; name: string; email: string; phone: string; lastVisit: string | null }

export const MAX_TITLE = 150 // mêmes limites que l'API de Bachir
export const MAX_DETAILS = 2000

// Ce que renvoie l'API (noms en snake_case, téléphone parfois absent).
type ApiPatient = { id: number; name: string; email: string; phone: string | null; last_visit: string | null }

export async function listPatients(): Promise<Patient[]> {
  const { data } = await request<{ data: ApiPatient[] }>('/patients?per_page=50')
  return data.map((p) => ({ id: p.id, name: p.name, email: p.email, phone: p.phone ?? '—', lastVisit: p.last_visit }))
}

export async function listPatientRecords(patientId: number): Promise<MedicalRecord[]> {
  const { data } = await request<{ data: MedicalRecord[] }>(`/patients/${patientId}/records?per_page=50`)
  return [...data].sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function addPatientRecord(patientId: number, title: string, details: string): Promise<void> {
  await request(`/patients/${patientId}/records`, {
    method: 'POST',
    body: JSON.stringify({ title, details: details || null }),
  })
}
