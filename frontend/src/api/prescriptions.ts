// Les ordonnances du patient connecté (lecture seule). FAUSSES données pour l'instant.
//
// Contrat proposé (à faire valider par Bachir) :
//   GET /prescriptions            -> la liste des ordonnances du patient connecté
//   GET /prescriptions/{id}/pdf   -> le PDF (téléchargement)
// Le patient n'est JAMAIS envoyé par le front : le serveur le connaît par la session.

export type Prescription = {
  id: number
  doctor: string
  issuedAt: string // date ISO
  medication: string
  instructions: string
}

const prescriptions: Prescription[] = [
  {
    id: 2,
    doctor: 'Dr Amina Benali',
    issuedAt: '2026-11-20T09:40:00.000Z',
    medication: 'Paracétamol 1 g',
    instructions: '1 comprimé jusqu’à 3 fois par jour, pendant 5 jours.',
  },
  {
    id: 1,
    doctor: 'Dr Karim Idrissi',
    issuedAt: '2026-09-14T08:30:00.000Z',
    medication: 'Vitamine D 100 000 UI',
    instructions: '1 ampoule buvable tous les 3 mois.',
  },
]

export async function listPrescriptions(): Promise<Prescription[]> {
  return [...prescriptions].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
}
