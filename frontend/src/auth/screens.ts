// Les rôles et les écrans de l'application, dans un seul tableau.
// Le menu et les routes sont construits à partir de ce tableau.
// Les noms de rôles de l'API (doctor, secretary) sont convertis dans api/auth.ts.

export type Role = 'patient' | 'medecin' | 'secretaire' | 'admin'

export const ROLE_LABELS: Record<Role, string> = {
  patient: 'Patient',
  medecin: 'Médecin',
  secretaire: 'Secrétaire',
  admin: 'Administrateur',
}

export type Screen = {
  role: Role
  path: string
  label: string
}

// Le premier écran de chaque rôle est son écran d'accueil.
export const SCREENS: Screen[] = [
  { role: 'patient', path: '/patient/rendez-vous', label: 'Mes rendez-vous' },
  { role: 'patient', path: '/patient/dossier', label: 'Mon dossier' },
  { role: 'patient', path: '/patient/ordonnances', label: 'Mes ordonnances' },
  { role: 'patient', path: '/patient/profil', label: 'Mon profil' },

  { role: 'medecin', path: '/medecin/agenda', label: 'Mon agenda' },
  { role: 'medecin', path: '/medecin/patients', label: 'Mes patients' },
  { role: 'medecin', path: '/medecin/profil', label: 'Mon profil' },

  { role: 'secretaire', path: '/secretariat/rendez-vous', label: 'Rendez-vous' },
  { role: 'secretaire', path: '/secretariat/patients', label: 'Patients' },
  { role: 'secretaire', path: '/secretariat/profil', label: 'Mon profil' },

  { role: 'admin', path: '/admin/comptes', label: 'Comptes et rôles' },
  { role: 'admin', path: '/admin/audit', label: "Journal d'audit" },
  { role: 'admin', path: '/admin/indicateurs', label: 'Indicateurs de sécurité' },
  { role: 'admin', path: '/admin/profil', label: 'Mon profil' },
]

export function screensOf(role: Role): Screen[] {
  return SCREENS.filter((screen) => screen.role === role)
}

export function homePathOf(role: Role): string {
  return screensOf(role)[0].path
}
