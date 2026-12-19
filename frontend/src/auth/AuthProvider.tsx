import { useState, type ReactNode } from 'react'
import { logout } from '../api/auth.ts'
import { setToken } from '../api/client.ts'
import { AuthContext, type User } from './useAuth.ts'

// Garde l'utilisateur connecté, en mémoire seulement : rien dans localStorage.
// Recharger la page déconnecte : le jeton est lui aussi gardé en mémoire (client.ts).
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)

  function signOut() {
    // On prévient le serveur pour qu'il supprime le jeton. Si cet appel échoue,
    // on oublie quand même le jeton ici.
    logout().catch(() => {})
    setToken(null)
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, signIn: setUser, signOut }}>{children}</AuthContext.Provider>
}
