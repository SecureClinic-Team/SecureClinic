// Les données de l'administrateur : comptes, journal d'audit, indicateurs.
// FAUSSES données pour l'instant, gardées en mémoire.
//
// Contrat proposé (à faire valider par Noura) :
//   GET   /admin/accounts            -> la liste des comptes
//   PATCH /admin/accounts/{id}       -> { role?, active? }
//   GET   /admin/audit               -> les événements du journal (lecture seule)
//   GET   /admin/indicators          -> les chiffres de sécurité
// Le serveur doit refuser tout cela à un non-administrateur.

import type { Role } from '../auth/screens.ts'

export type Account = { id: number; name: string; email: string; role: Role; active: boolean }

export type AuditEvent = {
  id: number
  at: string // date et heure ISO
  user: string
  action: string
  result: 'success' | 'failure'
}

export type Indicators = {
  failedLogins24h: number
  lockedAccounts: number
  mfaCoverage: number // pourcentage de comptes avec MFA
  auditEvents24h: number
}

function startingAccounts(): Account[] {
  return [
    { id: 1, name: 'Yassine El Amrani', email: 'yassine@exemple.com', role: 'patient', active: true },
    { id: 2, name: 'Dr Amina Benali', email: 'amina@exemple.com', role: 'medecin', active: true },
    { id: 3, name: 'Nadia Fassi', email: 'nadia@exemple.com', role: 'secretaire', active: true },
    { id: 4, name: 'Omar Tazi', email: 'omar@exemple.com', role: 'patient', active: false },
  ]
}

let accounts = startingAccounts()

// Pour les tests : on remet les données de départ.
export function resetFakeAccounts() {
  accounts = startingAccounts()
}

const minutesAgo = (m: number) => new Date(Date.now() - m * 60 * 1000).toISOString()

const events: AuditEvent[] = [
  { id: 5, at: minutesAgo(5), user: 'yassine@exemple.com', action: 'Connexion', result: 'success' },
  { id: 4, at: minutesAgo(32), user: 'inconnu@exemple.com', action: 'Connexion', result: 'failure' },
  { id: 3, at: minutesAgo(90), user: 'amina@exemple.com', action: 'Ajout au dossier', result: 'success' },
  { id: 2, at: minutesAgo(180), user: 'nadia@exemple.com', action: 'Annulation de rendez-vous', result: 'success' },
  { id: 1, at: minutesAgo(400), user: 'omar@exemple.com', action: 'Accès à un dossier refusé', result: 'failure' },
]

export async function listAccounts(): Promise<Account[]> {
  return accounts
}

export async function updateAccount(id: number, changes: Partial<Pick<Account, 'role' | 'active'>>): Promise<void> {
  accounts = accounts.map((a) => (a.id === id ? { ...a, ...changes } : a))
}

export async function listAuditEvents(): Promise<AuditEvent[]> {
  return events
}

export async function getIndicators(): Promise<Indicators> {
  return { failedLogins24h: 12, lockedAccounts: 1, mfaCoverage: 64, auditEvents24h: 238 }
}
