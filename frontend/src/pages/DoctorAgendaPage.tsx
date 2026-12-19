import { listDoctorAgenda, statusOf } from '../api/agenda.ts'
import Message from '../components/Message.tsx'
import Status from '../components/Status.tsx'
import Table from '../components/Table.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// L'écran « Mon agenda » du médecin : ses rendez-vous, en lecture seule.
export default function DoctorAgendaPage() {
  const { t, formatDateTime } = useLang()
  const { data, error } = useLoad(listDoctorAgenda)

  return (
    <>
      <h1>{t('Mon agenda')}</h1>

      {error && <Message kind="error">{error}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <Table
          caption="Mes rendez-vous"
          columns={['Date', 'Patient', 'Statut']}
          rows={data.map((a) => [formatDateTime(a.startsAt), a.patient, <Status key="status" label={statusOf(a)} />])}
          mutedRows={data.map((a) => a.status === 'cancelled')}
          emptyText="Vous n'avez aucun rendez-vous."
        />
      )}
    </>
  )
}
