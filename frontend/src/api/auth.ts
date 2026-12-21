// Connexion, inscription et déconnexion, avec l'API de Noura.
//   POST /login    -> { token, user: { name, role, ... } }, ou 403 si un code MFA est demandé
//   POST /register -> { token, user } (le serveur impose le rôle « patient »)
//   POST /logout   -> supprime le jeton côté serveur
//   POST /mfa/setup, POST /mfa/enable -> activation du MFA (jeton limité pour le personnel)
import type { User } from '../auth/useAuth.ts'
import { ApiError, GENERIC_ERROR, request, setToken } from './client.ts'
import { roleFromApi } from './roles.ts'

type ApiSession = { token: string; user: { name: string; role: string } }

// Ce que la page de connexion doit faire ensuite.
export type LoginResult =
  | { step: 'signed-in'; user: User }
  | { step: 'mfa-code' } // demander le code à 6 chiffres
  | { step: 'mfa-setup' } // le compte doit d'abord activer le MFA (jeton limité gardé en mémoire)

// Garde le jeton en mémoire et donne l'utilisateur au front.
function startSession(session: ApiSession): User {
  const role = roleFromApi(session.user.role)
  if (!role) throw new Error(GENERIC_ERROR) // rôle inconnu : on refuse
  setToken(session.token)
  return { name: session.user.name, role }
}

export async function login(email: string, password: string, mfaCode = ''): Promise<LoginResult> {
  const body = JSON.stringify({ email, password, ...(mfaCode && { mfa_code: mfaCode }) })
  try {
    const session = await request<ApiSession>('/login', { method: 'POST', body })
    return { step: 'signed-in', user: startSession(session) }
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      const reply = error.body as {
        requires_mfa_code?: boolean
        requires_mfa_setup?: boolean
        setup_token?: string
      } | null
      if (reply?.requires_mfa_code) return { step: 'mfa-code' }
      if (reply?.requires_mfa_setup && reply.setup_token) {
        // Jeton limité : il ne sert qu'à activer le MFA (le serveur refuse tout le reste).
        setToken(reply.setup_token)
        return { step: 'mfa-setup' }
      }
    }
    throw error
  }
}

export async function register(name: string, email: string, password: string, confirmation: string): Promise<User> {
  const body = JSON.stringify({ name, email, password, password_confirmation: confirmation })
  const session = await request<ApiSession>('/register', { method: 'POST', body })
  return startSession(session)
}

export function logout() {
  return request('/logout', { method: 'POST' })
}

// Première étape de l'activation : le serveur donne une clé secrète à saisir
// dans l'application d'authentification (ou un lien otpauth:// pour l'ouvrir).
export type MfaSetup = { secret: string; qrCodeUrl: string }

export async function startMfaSetup(): Promise<MfaSetup> {
  const reply = await request<{ secret: string; qr_code_url: string }>('/mfa/setup', { method: 'POST' })
  return { secret: reply.secret, qrCodeUrl: reply.qr_code_url }
}

// Deuxième étape : le code à 6 chiffres. Pour le personnel (jeton limité), le serveur supprime
// le jeton : on l'oublie aussi et il faut se reconnecter. Un patient déjà connecté reste connecté.
export async function enableMfa(code: string): Promise<void> {
  const reply = await request<{ relogin_required?: boolean }>('/mfa/enable', { method: 'POST', body: JSON.stringify({ code }) })
  if (reply.relogin_required !== false) setToken(null)
}

// Un patient peut désactiver son MFA facultatif, avec un code valide. Le serveur le refuse au personnel.
export async function disableMfa(code: string): Promise<void> {
  await request('/mfa/disable', { method: 'POST', body: JSON.stringify({ code }) })
}
