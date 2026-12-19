import { createContext, useContext } from 'react'
import type { Role } from './screens.ts'

export type User = {
  name: string
  role: Role
}

export type Auth = {
  user: User | null
  signIn: (user: User) => void
  signOut: () => void
}

export const AuthContext = createContext<Auth | null>(null)

// Donne accès à l'utilisateur connecté depuis n'importe quel écran.
export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return auth
}
