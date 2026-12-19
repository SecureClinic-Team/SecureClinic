// Les noms de rôles de l'API (doctor, secretary) et ceux du front.
import type { Role } from '../auth/screens.ts'

const FROM_API: Record<string, Role> = {
  patient: 'patient',
  doctor: 'medecin',
  secretary: 'secretaire',
  admin: 'admin',
}

export function roleFromApi(role: string): Role | undefined {
  return FROM_API[role]
}

export function roleToApi(role: Role): string {
  return Object.keys(FROM_API).find((apiRole) => FROM_API[apiRole] === role) as string
}
