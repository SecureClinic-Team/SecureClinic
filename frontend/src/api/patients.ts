// Les patients vus par le médecin et la secrétaire. FAUSSES données pour l'instant.
//
// Contrat proposé (à faire valider par Bachir) :
//   GET  /patients                    -> médecin : SES patients ; secrétaire : tous (sans données médicales)
//   GET  /patients/{id}/records       -> médecin seulement : le dossier du patient
//   POST /patients/{id}/records       -> médecin seulement : { title, details }
// Le serveur doit refuser le dossier à la secrétaire et au médecin qui n'est pas celui du patient.

import type { MedicalRecord } from './records.ts'

export type Patient = { id: number; name: string; email: string; phone: string; lastVisit: string | null }

export const MAX_TITLE = 150 // mêmes limites que l'API de Bachir
export const MAX_DETAILS = 2000

const patients: Patient[] = [
  { id: 1, name: 'Yassine El Amrani', email: 'yassine@exemple.com', phone: '06 11 11 11 11', lastVisit: '2026-12-02T10:00:00.000Z' },
  { id: 2, name: 'Salma Berrada', email: 'salma@exemple.com', phone: '06 22 22 22 22', lastVisit: '2026-11-18T14:30:00.000Z' },
  { id: 3, name: 'Omar Tazi', email: 'omar@exemple.com', phone: '06 33 33 33 33', lastVisit: null },
]

const records: Record<number, MedicalRecord[]> = {
  1: [
    { id: 11, title: 'Consultation de suivi', details: 'Tension stable. Continuer le traitement.', created_at: '2026-12-02T10:00:00.000Z' },
  ],
  2: [{ id: 21, title: 'Bilan sanguin', details: null, created_at: '2026-11-18T14:30:00.000Z' }],
  3: [],
}

let nextRecordId = 100

export async function listPatients(): Promise<Patient[]> {
  return patients
}

export async function listPatientRecords(patientId: number): Promise<MedicalRecord[]> {
  return [...(records[patientId] ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function addPatientRecord(patientId: number, title: string, details: string): Promise<void> {
  records[patientId] = [
    ...(records[patientId] ?? []),
    { id: nextRecordId++, title, details: details || null, created_at: new Date().toISOString() },
  ]
}
