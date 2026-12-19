// Les ordonnances du patient connecté (lecture seule), avec l'API de Bachir.
//
//   GET /prescriptions -> { data: [ { id, doctor, issued_at, medication, instructions } ] }
//   GET /prescriptions/{id}/pdf -> le PDF (téléchargement)
// Le patient n'est JAMAIS envoyé par le front : le serveur le connaît par le jeton.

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

export async function listPrescriptions(): Promise<Prescription[]> {
  const { data } = await request<{ data: ApiPrescription[] }>('/prescriptions?per_page=50')
  return data
    .map((p) => ({ id: p.id, doctor: p.doctor, issuedAt: p.issued_at, medication: p.medication, instructions: p.instructions }))
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
}
