// Le dossier médical du patient connecté (lecture seule).
//
// Pour l'instant ce sont de FAUSSES données (fictives). Les champs suivent
// déjà l'API de Bachir : GET /api/records renvoie { data: [ { id, title,
// details, created_at } ] }. Pour brancher la vraie API, on remplacera le
// contenu de listRecords() par : request<{ data: MedicalRecord[] }>('/records').
// Le patient n'est jamais envoyé : le serveur le connaît par la session.

export type MedicalRecord = {
  id: number
  title: string
  details: string | null
  created_at: string // date au format ISO
}

const records: MedicalRecord[] = [
  {
    id: 3,
    title: 'Vaccination antigrippale',
    details: null,
    created_at: '2026-11-20T09:30:00.000Z',
  },
  {
    id: 2,
    title: 'Bilan sanguin',
    details: 'Résultats dans les valeurs normales. Prochain contrôle dans 12 mois.',
    created_at: '2026-09-14T08:15:00.000Z',
  },
  {
    id: 1,
    title: 'Consultation de médecine générale',
    details: 'Tension normale. Fatigue passagère, repos conseillé. Contrôle dans 6 mois.',
    created_at: '2026-06-02T10:00:00.000Z',
  },
]

export async function listRecords(): Promise<MedicalRecord[]> {
  return [...records].sort((a, b) => b.created_at.localeCompare(a.created_at))
}
