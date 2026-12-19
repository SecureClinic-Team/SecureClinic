import { useState, type ReactNode } from 'react'
import { AuthContext, type User } from './useAuth.ts'

// Garde l'utilisateur connecté, en mémoire seulement : rien dans localStorage.
// TODO : quand l'API sera prête, charger l'utilisateur avec GET /api/user.
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)

  return (
    <AuthContext.Provider
      value={{ user, signIn: setUser, signOut: () => setUser(null) }}
    >
      {children}
    </AuthContext.Provider>
  )
}
