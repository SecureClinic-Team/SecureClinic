import { useEffect, useId, useState, type FormEvent } from 'react'
import {
  bookAppointment,
  canCancel,
  cancelAppointment,
  listAppointments,
  listDoctors,
  listSlots,
  type Appointment,
  type Doctor,
} from '../api/appointments.ts'
import { GENERIC_ERROR } from '../api/client.ts'
import Message from '../components/Message.tsx'
import Table from '../components/Table.tsx'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeStyle: 'short' })
const formatDate = (iso: string) => dateFormat.format(new Date(iso))

function statusLabel(appointment: Appointment): string {
  if (appointment.status === 'cancelled') return 'Annulé'
  return new Date(appointment.startsAt) < new Date() ? 'Passé' : 'À venir'
}

// L'écran « Mes rendez-vous » du patient : la liste, l'annulation et la réservation.
export default function PatientAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[] | null>(null)
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Formulaire de réservation
  const [doctorId, setDoctorId] = useState('')
  const [slots, setSlots] = useState<string[]>([])
  const [slot, setSlot] = useState('')
  const doctorFieldId = useId()
  const slotFieldId = useId()

  // Charge (ou recharge) la liste. Toute erreur donne le même message générique.
  function refresh() {
    return listAppointments()
      .then(setAppointments)
      .catch(() => setError(GENERIC_ERROR))
  }

  useEffect(() => {
    refresh()
    listDoctors()
      .then(setDoctors)
      .catch(() => setError(GENERIC_ERROR))
  }, [])

  function handleDoctorChange(value: string) {
    setDoctorId(value)
    setSlot('')
    setSlots([])
    if (value === '') return
    listSlots(Number(value))
      .then(setSlots)
      .catch(() => setError(GENERIC_ERROR))
  }

  async function handleBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      await bookAppointment(Number(doctorId), slot)
      setNotice('Rendez-vous réservé.')
      handleDoctorChange('')
      await refresh()
    } catch {
      setError(GENERIC_ERROR)
    }
  }

  async function handleCancel(appointment: Appointment) {
    setError('')
    setNotice('')
    try {
      await cancelAppointment(appointment.id)
      setNotice('Rendez-vous annulé.')
      await refresh()
    } catch {
      setError(GENERIC_ERROR)
    }
  }

  const rows = (appointments ?? []).map((appointment) => [
    appointment.doctor,
    appointment.specialty,
    formatDate(appointment.startsAt),
    statusLabel(appointment),
    appointment.status === 'planned' && new Date(appointment.startsAt) > new Date() ? (
      <button
        type="button"
        className="small"
        disabled={!canCancel(appointment)}
        aria-label={`Annuler le rendez-vous du ${formatDate(appointment.startsAt)} avec ${appointment.doctor}`}
        onClick={() => handleCancel(appointment)}
      >
        Annuler
      </button>
    ) : (
      '—'
    ),
  ])

  return (
    <>
      <h1>Mes rendez-vous</h1>

      {error && <Message kind="error">{error}</Message>}
      {notice && <Message kind="empty">{notice}</Message>}

      <section className="card" aria-labelledby="booking-title">
        <h2 id="booking-title">Prendre un rendez-vous</h2>
        <form className="booking-form" onSubmit={handleBook}>
          <div className="field">
            <label htmlFor={doctorFieldId}>Médecin</label>
            <select
              id={doctorFieldId}
              value={doctorId}
              onChange={(event) => handleDoctorChange(event.target.value)}
              required
            >
              <option value="">Choisir un médecin</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name} ({doctor.specialty})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={slotFieldId}>Créneau</label>
            <select
              id={slotFieldId}
              value={slot}
              onChange={(event) => setSlot(event.target.value)}
              disabled={slots.length === 0}
              required
            >
              <option value="">Choisir un créneau</option>
              {slots.map((value) => (
                <option key={value} value={value}>
                  {formatDate(value)}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={slot === ''}>
            Réserver
          </button>
        </form>
      </section>

      {appointments === null && !error ? (
        <Message kind="loading">Chargement…</Message>
      ) : (
        <>
          <Table
            caption="Liste de mes rendez-vous"
            columns={['Médecin', 'Spécialité', 'Date', 'Statut', 'Action']}
            rows={rows}
            emptyText="Vous n'avez aucun rendez-vous."
          />
          <p className="hint">Un rendez-vous ne peut plus être annulé moins de 24 h avant.</p>
        </>
      )}
    </>
  )
}
