import { request } from './client.ts'

// Journal d'audit (vrai : /medical-access-logs) et indicateurs (FAUSSES données, pas encore de route).
//
// Contrat proposé (à faire valider par l'équipe) :
//   GET   /admin/indicators          -> les chiffres de sécurité
// Le serveur doit refuser tout cela à un non-administrateur.

export type AuditEvent = {
  id: number
  at: string // date et heure ISO
  actorId: number // le journal garde le numéro de l'utilisateur, pas son nom
  action: string
  result: 'success' | 'failure'
}

export type Indicators = {
  failedLogins24h: number
  lockedAccounts: number
  mfaCoverage: number // pourcentage de comptes avec MFA
  auditEvents24h: number
}

// Le journal d'accès médical (GET /medical-access-logs, réservé à l'administrateur).
// Il ne contient jamais le contenu médical : seulement qui a fait quoi, et si c'était permis.
type ApiLog = { id: number; actor_id: number | null; resource_type: string; action: string; outcome: string; created_at: string }

const ACTIONS: Record<string, string> = {
  'patient_record:list': 'Consultation de son dossier',
  'patient_record:list_patient_records': "Consultation d'un dossier",
  'patient_record:create_patient_record': 'Ajout au dossier',
  'prescription:list': 'Consultation de ses ordonnances',
  'prescription:list_issued': 'Consultation des ordonnances émises',
  'prescription:list_patient_prescriptions': "Consultation des ordonnances d'un patient",
  'prescription:create': "Création d'une ordonnance",
  'prescription:download_pdf': "Téléchargement d'une ordonnance",
}

export async function listAuditEvents(): Promise<AuditEvent[]> {
  const reply = await request<{ data: ApiLog[] }>('/medical-access-logs?per_page=50')
  return reply.data.map((log) => ({
    id: log.id,
    at: log.created_at,
    actorId: log.actor_id ?? 0,
    action: ACTIONS[`${log.resource_type}:${log.action}`] ?? 'Accès à un dossier',
    result: log.outcome === 'allowed' ? 'success' : 'failure',
  }))
}

export async function getIndicators(): Promise<Indicators> {
  return { failedLogins24h: 12, lockedAccounts: 1, mfaCoverage: 64, auditEvents24h: 238 }
}
