import { request } from './client.ts'

// Le profil de la personne connectée et le changement de son mot de passe.
//   GET  /user                  -> { name, email, mfa_enabled, ... }
//   POST /user/change-password  -> { current_password, password, password_confirmation }
// Les mots de passe ne sont jamais gardés ni affichés par le front.

export type Profile = { name: string; email: string; mfaEnabled: boolean }

// Règle du serveur : 12 caractères, majuscule, minuscule, chiffre et symbole.
export const MIN_PASSWORD_LENGTH = 12

// Même contrôle que le serveur, pour prévenir l'utilisateur avant l'envoi.
export function isStrongPassword(password: string): boolean {
  return (
    password.length >= MIN_PASSWORD_LENGTH &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  )
}

export async function getProfile(): Promise<Profile> {
  const user = await request<{ name: string; email: string; mfa_enabled: boolean }>('/user')
  return { name: user.name, email: user.email, mfaEnabled: user.mfa_enabled }
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const body = JSON.stringify({
    current_password: currentPassword,
    password: newPassword,
    password_confirmation: newPassword,
  })
  await request('/user/change-password', { method: 'POST', body })
}
