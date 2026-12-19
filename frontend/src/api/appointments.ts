// Les rendez-vous du patient connecté.
//
// Pour l'instant ce sont de FAUSSES données, gardées en mémoire (données
// fictives uniquement). Quand l'API de Bachir existera, on remplacera le
// contenu des fonctions par des appels à request() ; les écrans ne changent pas.
//
// Contrat proposé (à faire valider par Bachir) :
//   GET    /appointments           -> la liste des rendez-vous du patient connecté
//   GET    /doctors                -> la liste des médecins
//   GET    /doctors/{id}/slots     -> les créneaux libres d'un médecin
//   POST   /appointments           -> { doctor_id, starts_at }
//   DELETE /appointments/{id}      -> annule (refusé s'il reste moins de 24 h)
// Le patient n'est JAMAIS envoyé par le front : le serveur le connaît par la session.

export type Doctor = { id: number; name: string; specialty: string }

export type Appointment = {
  id: number
  doctor: string
  specialty: string
  startsAt: string // date et heure au format ISO
  status: 'planned' | 'cancelled'
}

const HOUR = 60 * 60 * 1000

// Règle du projet : pas d'annulation à moins de 24 h du rendez-vous.
// Ce contrôle aide l'utilisateur. Le serveur doit le refaire.
export function canCancel(appointment: Appointment, now = new Date()): boolean {
  const remaining = new Date(appointment.startsAt).getTime() - now.getTime()
  return appointment.status === 'planned' && remaining >= 24 * HOUR
}

// ---------- fausses données ----------

const doctors: Doctor[] = [
  { id: 1, name: 'Dr Amina Benali', specialty: 'Médecine générale' },
  { id: 2, name: 'Dr Karim Idrissi', specialty: 'Cardiologie' },
  { id: 3, name: 'Dr Salma Haddad', specialty: 'Dermatologie' },
]

function startingAppointments(): Appointment[] {
  const now = Date.now()
  const at = (offset: number) => new Date(now + offset).toISOString()
  return [
    { id: 1, doctor: doctors[0].name, specialty: doctors[0].specialty, startsAt: at(3 * 24 * HOUR), status: 'planned' },
    { id: 2, doctor: doctors[1].name, specialty: doctors[1].specialty, startsAt: at(5 * HOUR), status: 'planned' },
    { id: 3, doctor: doctors[1].name, specialty: doctors[1].specialty, startsAt: at(-10 * 24 * HOUR), status: 'planned' },
    { id: 4, doctor: doctors[2].name, specialty: doctors[2].specialty, startsAt: at(7 * 24 * HOUR), status: 'cancelled' },
  ]
}

let appointments = startingAppointments()

// Pour les tests : revient aux données de départ.
export function resetFakeAppointments() {
  appointments = startingAppointments()
}

// ---------- fonctions utilisées par les écrans ----------

export async function listAppointments(): Promise<Appointment[]> {
  return [...appointments].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

export async function listDoctors(): Promise<Doctor[]> {
  return doctors
}

// Créneaux libres : 2 par jour (9 h et 14 h 30), du jour +2 au jour +6.
export async function listSlots(doctorId: number): Promise<string[]> {
  const doctor = doctors.find((d) => d.id === doctorId)
  if (!doctor) throw new Error('Médecin inconnu')

  const slots: string[] = []
  for (let day = 2; day <= 6; day++) {
    for (const [hour, minute] of [[9, 0], [14, 30]]) {
      const date = new Date()
      date.setDate(date.getDate() + day)
      date.setHours(hour, minute, 0, 0)
      slots.push(date.toISOString())
    }
  }
  const alreadyBooked = (slot: string) =>
    appointments.some((a) => a.doctor === doctor.name && a.status === 'planned' && a.startsAt === slot)
  return slots.filter((slot) => !alreadyBooked(slot))
}

export async function bookAppointment(doctorId: number, startsAt: string): Promise<void> {
  const doctor = doctors.find((d) => d.id === doctorId)
  if (!doctor || !(await listSlots(doctorId)).includes(startsAt)) {
    throw new Error('Créneau indisponible')
  }
  const id = Math.max(0, ...appointments.map((a) => a.id)) + 1
  appointments = [...appointments, { id, doctor: doctor.name, specialty: doctor.specialty, startsAt, status: 'planned' }]
}

export async function cancelAppointment(id: number): Promise<void> {
  const appointment = appointments.find((a) => a.id === id)
  if (!appointment || !canCancel(appointment)) throw new Error('Annulation impossible')
  appointments = appointments.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a))
}
