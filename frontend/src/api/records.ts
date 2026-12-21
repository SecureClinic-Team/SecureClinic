// Le dossier médical du patient connecté, avec l'API de Bachir.
//
//   GET  /records -> { data: [ { id, title, details, doctor, created_at } ] }
//   POST /records { title, details } -> le patient ajoute sa propre entrée
// Le patient n'est jamais envoyé : le serveur le connaît par le jeton.
// La liste est paginée : on demande la taille maximum (50) en une seule page.

import { request } from './client.ts'

export type MedicalRecord = {
  id: number
  title: string
  details: string | null
  created_at: string // date au format ISO
}

export async function listRecords(): Promise<MedicalRecord[]> {
  const { data } = await request<{ data: MedicalRecord[] }>('/records?per_page=50')
  return [...data].sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function addRecord(title: string, details: string): Promise<void> {
  await request('/records', { method: 'POST', body: JSON.stringify({ title, details }) })
}
