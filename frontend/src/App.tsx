import type { ReactElement } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth/useAuth.ts'
import RequireRole from './auth/RequireRole.tsx'
import { ROLE_LABELS, SCREENS, homePathOf, type Role } from './auth/screens.ts'
import AppLayout from './components/AppLayout.tsx'
import ComingSoonPage from './pages/ComingSoonPage.tsx'
import ForbiddenPage from './pages/ForbiddenPage.tsx'
import LoginPage from './pages/LoginPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import PatientAppointmentsPage from './pages/PatientAppointmentsPage.tsx'
import PatientRecordPage from './pages/PatientRecordPage.tsx'
import RegisterPage from './pages/RegisterPage.tsx'

const ROLES = Object.keys(ROLE_LABELS) as Role[]

// Les écrans déjà développés. Les autres affichent « bientôt disponible ».
const PAGES: Record<string, ReactElement> = {
  '/patient/rendez-vous': <PatientAppointmentsPage />,
  '/patient/dossier': <PatientRecordPage />,
}

// La racine "/" envoie vers l'accueil du rôle, ou vers la connexion.
function Home() {
  const { user } = useAuth()
  return <Navigate to={user ? homePathOf(user.role) : '/connexion'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/connexion" element={<LoginPage />} />
      <Route path="/inscription" element={<RegisterPage />} />
      <Route path="/acces-refuse" element={<ForbiddenPage />} />

      {/* Un groupe de routes par rôle, avec le menu autour */}
      {ROLES.map((role) => (
        <Route key={role} element={<RequireRole role={role} />}>
          <Route element={<AppLayout />}>
            {SCREENS.filter((screen) => screen.role === role).map((screen) => (
              <Route
                key={screen.path}
                path={screen.path}
                element={PAGES[screen.path] ?? <ComingSoonPage title={screen.label} />}
              />
            ))}
          </Route>
        </Route>
      ))}

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
