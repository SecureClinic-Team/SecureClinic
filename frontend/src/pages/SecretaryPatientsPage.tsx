import { listPatients } from '../api/patients.ts'
import Message from '../components/Message.tsx'
import Note from '../components/Note.tsx'
import Table from '../components/Table.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// L'écran « Patients » de la secrétaire : les coordonnées seulement.
// Pas de dossier médical ici : la secrétaire n'en a pas besoin (moindre privilège).
export default function SecretaryPatientsPage() {
  const { t } = useLang()
  const { data, error } = useLoad(listPatients)

  return (
    <>
      <h1>{t('Patients')}</h1>
      <Note title="Accès limité">Coordonnées seulement : les dossiers médicaux ne sont pas accessibles ici.</Note>

      {error && <Message kind="error">{error}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <Table
          caption="Liste des patients"
          columns={['Patient', 'Adresse e-mail', 'Téléphone']}
          rows={data.map((p) => [p.name, p.email, p.phone])}
          emptyText="Aucun patient."
        />
      )}
    </>
  )
}
