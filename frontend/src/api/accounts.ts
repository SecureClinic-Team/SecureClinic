// Les comptes, pour l'administrateur (API de Noura, réservée au rôle admin).
//   GET   /admin/users                -> la liste (paginée)
//   PATCH /admin/users/{id}  { role } -> changer le rôle
//   POST  /admin/users/{id}/unlock    -> débloquer un compte verrouillé
//   POST  /admin/users/{id}/force-mfa -> remettre le MFA à zéro (personnel seulement)
//   POST  /admin/users/{id}/reset-password -> nouveau mot de passe temporaire
//   POST  /admin/users { name, email, password, password_confirmation, role } -> créer un compte
//   DELETE /admin/users/{id}          -> supprimer un compte (pas le sien)
// Le serveur refuse tout cela à un non-administrateur.
import type { Role } from '../auth/screens.ts'
import { request } from './client.ts'
import { roleFromApi, roleToApi } from './roles.ts'

export type Account = {
  id: number
  name: string
  email: string
  role: Role
  mfaEnabled: boolean
  locked: boolean // verrouillé après trop d'échecs de connexion
}

type ApiUser = {
  id: number
  name: string
  email: string
  role: string
  mfa_enabled: boolean
  locked_until: string | null
}

export async function listAccounts(): Promise<Account[]> {
  const reply = await request<{ data: ApiUser[] }>('/admin/users?per_page=50')
  return reply.data.flatMap((user) => {
    const role = roleFromApi(user.role)
    if (!role) return [] // rôle inconnu : on ne l'affiche pas
    const locked = user.locked_until !== null && new Date(user.locked_until) > new Date()
    return [{ id: user.id, name: user.name, email: user.email, role, mfaEnabled: user.mfa_enabled, locked }]
  })
}

export async function changeRole(id: number, role: Role): Promise<void> {
  await request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify({ role: roleToApi(role) }) })
}

export async function unlockAccount(id: number): Promise<void> {
  await request(`/admin/users/${id}/unlock`, { method: 'POST' })
}

export async function forceMfa(id: number): Promise<void> {
  await request(`/admin/users/${id}/force-mfa`, { method: 'POST' })
}

// Le serveur renvoie le mot de passe temporaire une seule fois : on le rend à l'écran, sans le garder.
export async function resetPassword(id: number): Promise<string> {
  const reply = await request<{ temporary_password: string }>(`/admin/users/${id}/reset-password`, { method: 'POST' })
  return reply.temporary_password
}

export async function createAccount(name: string, email: string, password: string, role: Role): Promise<void> {
  await request('/admin/users', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, password_confirmation: password, role: roleToApi(role) }),
  })
}

export async function deleteAccount(id: number): Promise<void> {
  await request(`/admin/users/${id}`, { method: 'DELETE' })
}
