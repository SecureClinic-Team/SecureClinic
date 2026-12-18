import { listPrescriptions } from '../api/prescriptions.ts'
import Message from '../components/Message.tsx'
import Note from '../components/Note.tsx'
import Table from '../components/Table.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// L'écran « Mes ordonnances » du patient : lecture seule.
export default function PatientPrescriptionsPage() {
  const { t, formatDate } = useLang()
  const { data, error } = useLoad(listPrescriptions)

  return (
    <>
      <h1>{t('Mes ordonnances')}</h1>
      <Note title="Téléchargement">Le téléchargement du PDF sera disponible avec l'API des ordonnances.</Note>

      {error && <Message kind="error">{error}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <Table
          caption="Liste de mes ordonnances"
          columns={['Date', 'Médecin', 'Médicament', 'Posologie']}
          rows={data.map((p) => [formatDate(p.issuedAt), p.doctor, p.medication, p.instructions])}
          emptyText="Vous n'avez aucune ordonnance."
        />
      )}
    </>
  )
}
