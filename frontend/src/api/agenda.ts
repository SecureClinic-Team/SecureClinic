// Les rendez-vous vus par le médecin (les siens) et par la secrétaire (tous).
// FAUSSES données pour l'instant, gardées en mémoire.
//
// Contrat proposé (à faire valider par Bachir) :
//   GET    /agenda                    -> médecin : ses rendez-vous
//   GET    /staff/appointments        -> secrétaire : tous les rendez-vous
//   DELETE /staff/appointments/{id}   -> secrétaire : annule un rendez-vous

export type StaffAppointment = {
  id: number
  patient: string
  doctor: string
  startsAt: string // date et heure ISO
  status: 'planned' | 'cancelled'
}

// Le statut affiché : Annulé, Passé ou À venir.
export function statusOf(appointment: StaffAppointment): string {
  if (appointment.status === 'cancelled') return 'Annulé'
  return new Date(appointment.startsAt) < new Date() ? 'Passé' : 'À venir'
}

const HOUR = 60 * 60 * 1000
const at = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString()

function startingAppointments(): StaffAppointment[] {
  return [
    { id: 1, patient: 'Yassine El Amrani', doctor: 'Dr Amina Benali', startsAt: at(3), status: 'planned' },
    { id: 2, patient: 'Salma Berrada', doctor: 'Dr Amina Benali', startsAt: at(27), status: 'planned' },
    { id: 3, patient: 'Omar Tazi', doctor: 'Dr Karim Idrissi', startsAt: at(50), status: 'planned' },
    { id: 4, patient: 'Yassine El Amrani', doctor: 'Dr Amina Benali', startsAt: at(-72), status: 'planned' },
    { id: 5, patient: 'Salma Berrada', doctor: 'Dr Salma Haddad', startsAt: at(96), status: 'cancelled' },
  ]
}

let appointments = startingAppointments()

// Pour les tests : on remet les données de départ.
export function resetFakeAgenda() {
  appointments = startingAppointments()
}

const byDate = (a: StaffAppointment, b: StaffAppointment) => a.startsAt.localeCompare(b.startsAt)

// Médecin : on simule « Dr Amina Benali ».
export async function listDoctorAgenda(): Promise<StaffAppointment[]> {
  return appointments.filter((a) => a.doctor === 'Dr Amina Benali').sort(byDate)
}

export async function listAllAppointments(): Promise<StaffAppointment[]> {
  return [...appointments].sort(byDate)
}

export async function cancelAnyAppointment(id: number): Promise<void> {
  appointments = appointments.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a))
}
