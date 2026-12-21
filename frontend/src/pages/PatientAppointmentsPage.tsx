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
import BookingCalendar from '../components/BookingCalendar.tsx'
import Message from '../components/Message.tsx'
import Note from '../components/Note.tsx'
import Status from '../components/Status.tsx'
import Table from '../components/Table.tsx'
import { useLang } from '../i18n/useLang.ts'

// « dans 5 heures », « dans 3 jours » : le temps qu'il reste avant le rendez-vous.
function timeUntil(iso: string, relative: Intl.RelativeTimeFormat): string {
  const hours = Math.round((new Date(iso).getTime() - Date.now()) / (60 * 60 * 1000))
  return hours < 48 ? relative.format(hours, 'hour') : relative.format(Math.round(hours / 24), 'day')
}

function statusLabel(appointment: Appointment): string {
  if (appointment.status === 'cancelled') return 'Annulé'
  return new Date(appointment.startsAt) < new Date() ? 'Passé' : 'À venir'
}

// L'écran « Mes rendez-vous » du patient : la liste, l'annulation et la réservation.
export default function PatientAppointmentsPage() {
  const { t, locale, formatDateTime: formatDate } = useLang()
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const [appointments, setAppointments] = useState<Appointment[] | null>(null)
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Formulaire de réservation
  const [doctorId, setDoctorId] = useState('')
  const [slots, setSlots] = useState<string[]>([])
  const [slot, setSlot] = useState('')
  const doctorFieldId = useId()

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
      setNotice(t('Rendez-vous réservé.'))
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
      setNotice(t('Rendez-vous annulé.'))
      await refresh()
    } catch {
      setError(GENERIC_ERROR)
    }
  }

  // Le prochain rendez-vous : le plus proche parmi ceux qui sont prévus et à venir.
  const next = (appointments ?? [])
    .filter((a) => a.status === 'planned' && new Date(a.startsAt) > new Date())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]

  const rows = (appointments ?? []).map((appointment) => [
    appointment.doctor,
    t(appointment.specialty),
    formatDate(appointment.startsAt),
    <Status key="status" label={statusLabel(appointment)} />,
    appointment.status === 'planned' && new Date(appointment.startsAt) > new Date() ? (
      <button
        type="button"
        className="small"
        disabled={!canCancel(appointment)}
        aria-label={t('Annuler le rendez-vous du {date} avec {doctor}', { date: formatDate(appointment.startsAt), doctor: appointment.doctor })}
        onClick={() => handleCancel(appointment)}
      >
        {t('Annuler')}
      </button>
    ) : (
      '—'
    ),
  ])

  return (
    <>
      <h1>{t('Mes rendez-vous')}</h1>

      {error && <Message kind="error">{error}</Message>}
      {notice && <Message kind="success">{notice}</Message>}

      {next && (
        <section className="next-card" aria-labelledby="next-title">
          <h2 id="next-title">{t('Prochain rendez-vous, {when}', { when: timeUntil(next.startsAt, relative) })}</h2>
          <p className="next-date">{formatDate(next.startsAt)}</p>
          <p className="next-doctor">
            <bdi>{next.doctor}</bdi>, {t(next.specialty)}
          </p>
        </section>
      )}

      <section className="card" aria-labelledby="booking-title">
        <h2 id="booking-title">{t('Prendre un rendez-vous')}</h2>
        <form className="booking-form" onSubmit={handleBook}>
          <div className="field">
            <label htmlFor={doctorFieldId}>{t('Médecin')}</label>
            <select
              id={doctorFieldId}
              value={doctorId}
              onChange={(event) => handleDoctorChange(event.target.value)}
              required
            >
              <option value="">{t('Choisir un médecin')}</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name} ({t(doctor.specialty)})
                </option>
              ))}
            </select>
          </div>
          {doctorId === '' ? (
            <p className="booking-empty">{t("Choisissez d'abord un médecin pour voir ses créneaux.")}</p>
          ) : (
            <BookingCalendar key={doctorId} slots={slots} value={slot} onChange={setSlot} />
          )}
          <div className="booking-footer">
            <p>
              <span className="hint">{t('Créneau choisi')}</span>
              <strong>{slot === '' ? t('Aucun pour le moment') : formatDate(slot)}</strong>
            </p>
            <button type="submit" disabled={slot === ''}>
              {t('Réserver')}
            </button>
          </div>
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
            mutedRows={(appointments ?? []).map((a) => a.status === 'cancelled')}
            emptyText="Vous n'avez aucun rendez-vous."
          />
          <Note title="Annulation">Un rendez-vous ne peut plus être annulé moins de 24 h avant.</Note>
        </>
      )}
    </>
  )
}
