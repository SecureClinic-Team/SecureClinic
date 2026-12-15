import { Navigate, Outlet } from 'react-router'
import { useAuth } from './useAuth.ts'
import type { Role } from './screens.ts'

// Protège un groupe de routes.
// Attention : ceci est un confort pour l'utilisateur. C'est le serveur
// (l'API) qui décide vraiment de ce qu'un rôle a le droit de voir.
export default function RequireRole({ role }: { role: Role }) {
  const { user } = useAuth()

  if (!user) return <Navigate to="/connexion" replace />
  if (user.role !== role) return <Navigate to="/acces-refuse" replace />
  return <Outlet />
}
