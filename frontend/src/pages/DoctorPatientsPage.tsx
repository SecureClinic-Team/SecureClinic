import { useState, type FormEvent } from 'react'
import { GENERIC_ERROR } from '../api/client.ts'
import { MAX_DETAILS, MAX_TITLE, addPatientRecord, listPatientRecords, listPatients, type Patient } from '../api/patients.ts'
import Message from '../components/Message.tsx'
import RecordList from '../components/RecordList.tsx'
import Table from '../components/Table.tsx'
import TextField from '../components/TextField.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// Le dossier d'un patient : la liste, et le formulaire pour ajouter une entrée.
function PatientRecords({ patient }: { patient: Patient }) {
  const { t } = useLang()
  const { data, error, reload } = useLoad(() => listPatientRecords(patient.id))
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [formError, setFormError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await addPatientRecord(patient.id, title.trim(), details.trim())
      setTitle('')
      setDetails('')
      setFormError('')
      reload()
    } catch {
      setFormError(GENERIC_ERROR)
    }
  }

  return (
    <section className="card" aria-labelledby="record-title">
      <h2 id="record-title">{t('Dossier de {name}', { name: patient.name })}</h2>
      {error && <Message kind="error">{error}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && <RecordList records={data} />}

      <h3>{t('Ajouter une entrée')}</h3>
      {formError && <Message kind="error">{formError}</Message>}
      <form onSubmit={handleSubmit}>
        <TextField label="Titre" maxLength={MAX_TITLE} value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="field">
          <label htmlFor="record-details">{t('Détails')}</label>
          <textarea
            id="record-details"
            maxLength={MAX_DETAILS}
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
        </div>
        <button type="submit">{t('Ajouter au dossier')}</button>
      </form>
    </section>
  )
}

// L'écran « Mes patients » du médecin : la liste, puis le dossier du patient choisi.
export default function DoctorPatientsPage() {
  const { t, formatDate } = useLang()
  const { data, error } = useLoad(listPatients)
  const [selected, setSelected] = useState<Patient | null>(null)

  return (
    <>
      <h1>{t('Mes patients')}</h1>

      {error && <Message kind="error">{error}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <Table
          caption="Liste de mes patients"
          columns={['Patient', 'Dernière visite', 'Dossier']}
          rows={data.map((patient) => [
            patient.name,
            patient.lastVisit ? formatDate(patient.lastVisit) : '—',
            <button
              key="open"
              type="button"
              className="small"
              aria-label={t('Ouvrir le dossier de {name}', { name: patient.name })}
              onClick={() => setSelected(patient)}
            >
              {t('Ouvrir')}
            </button>,
          ])}
          emptyText="Vous n'avez aucun patient."
        />
      )}

      {/* key : le dossier se recharge quand on change de patient */}
      {selected && <PatientRecords key={selected.id} patient={selected} />}
    </>
  )
}
