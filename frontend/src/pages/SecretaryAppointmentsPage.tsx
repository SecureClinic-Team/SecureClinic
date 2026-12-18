import { useState } from 'react'
import { cancelAnyAppointment, listAllAppointments, statusOf } from '../api/agenda.ts'
import { GENERIC_ERROR } from '../api/client.ts'
import Message from '../components/Message.tsx'
import Status from '../components/Status.tsx'
import Table from '../components/Table.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// L'écran « Rendez-vous » de la secrétaire : tous les rendez-vous, avec annulation.
export default function SecretaryAppointmentsPage() {
  const { t, formatDateTime } = useLang()
  const { data, error, reload } = useLoad(listAllAppointments)
  const [actionError, setActionError] = useState('')

  async function handleCancel(id: number) {
    try {
      await cancelAnyAppointment(id)
      setActionError('')
      reload()
    } catch {
      setActionError(GENERIC_ERROR)
    }
  }

  return (
    <>
      <h1>{t('Rendez-vous')}</h1>

      {(error || actionError) && <Message kind="error">{error || actionError}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <Table
          caption="Tous les rendez-vous"
          columns={['Date', 'Patient', 'Médecin', 'Statut', 'Action']}
          rows={data.map((a) => [
            formatDateTime(a.startsAt),
            a.patient,
            a.doctor,
            <Status key="status" label={statusOf(a)} />,
            statusOf(a) === 'À venir' ? (
              <button
                type="button"
                className="small"
                aria-label={t('Annuler le rendez-vous de {patient} du {date}', { patient: a.patient, date: formatDateTime(a.startsAt) })}
                onClick={() => handleCancel(a.id)}
              >
                {t('Annuler')}
              </button>
            ) : (
              '—'
            ),
          ])}
          mutedRows={data.map((a) => a.status === 'cancelled')}
          emptyText="Aucun rendez-vous."
        />
      )}
    </>
  )
}
