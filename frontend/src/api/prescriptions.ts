// Les ordonnances du patient connecté (lecture seule), avec l'API de Bachir.
//
//   GET /prescriptions -> { data: [ { id, doctor, issued_at, medication, instructions } ] }
//   GET /prescriptions/{id}/pdf -> le PDF (téléchargement)
// Le patient n'est JAMAIS envoyé par le front : le serveur le connaît par le jeton.
//
// Côté médecin :
//   GET  /patients/{id}/prescriptions -> les ordonnances d'un patient
//   POST /patients/{id}/prescriptions -> envoi d'une ordonnance (médicament, instructions, PDF)
// Le serveur refuse tout sauf le médecin traitant, et vérifie lui-même que c'est un vrai PDF.

import { request, requestPdf } from './client.ts'

export type Prescription = {
  id: number
  doctor: string
  issuedAt: string // date ISO
  medication: string
  instructions: string
}

// Ce que renvoie l'API (noms en snake_case).
type ApiPrescription = {
  id: number
  doctor: string
  issued_at: string
  medication: string
  instructions: string
}

// Le fichier PDF d'une ordonnance (le serveur vérifie qu'elle est bien à ce patient).
export function downloadPrescriptionPdf(id: number): Promise<Blob> {
  return requestPdf(`/prescriptions/${id}/pdf`)
}

function fromApi(p: ApiPrescription): Prescription {
  return { id: p.id, doctor: p.doctor, issuedAt: p.issued_at, medication: p.medication, instructions: p.instructions }
}

function newestFirst(list: Prescription[]): Prescription[] {
  return list.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
}

export async function listPrescriptions(): Promise<Prescription[]> {
  const { data } = await request<{ data: ApiPrescription[] }>('/prescriptions?per_page=50')
  return newestFirst(data.map(fromApi))
}

// Les ordonnances d'un patient, pour son médecin traitant.
export async function listPatientPrescriptions(patientId: number): Promise<Prescription[]> {
  const { data } = await request<{ data: ApiPrescription[] }>(`/patients/${patientId}/prescriptions?per_page=50`)
  return newestFirst(data.map(fromApi))
}

export const MAX_MEDICATION = 255
export const MAX_INSTRUCTIONS = 2000
export const MAX_PDF_BYTES = 5 * 1024 * 1024 // 5 Mo, comme le serveur

// Ce contrôle aide le médecin avant l'envoi. Le serveur refait les mêmes vérifications.
export function isValidPdf(file: File): boolean {
  return file.type === 'application/pdf' && file.size > 0 && file.size <= MAX_PDF_BYTES
}

export async function addPrescription(patientId: number, medication: string, instructions: string, pdf: File): Promise<void> {
  const form = new FormData()
  form.append('medication', medication)
  form.append('instructions', instructions)
  form.append('pdf', pdf)
  await request(`/patients/${patientId}/prescriptions`, { method: 'POST', body: form })
}
