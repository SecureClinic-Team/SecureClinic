import { useEffect, useState, type FormEvent } from 'react'
import { GENERIC_ERROR } from '../api/client.ts'
import { MAX_DETAILS, MAX_TITLE } from '../api/patients.ts'
import { addRecord, listRecords, type MedicalRecord } from '../api/records.ts'
import Message from '../components/Message.tsx'
import Note from '../components/Note.tsx'
import RecordList from '../components/RecordList.tsx'
import TextField from '../components/TextField.tsx'
import { useLang } from '../i18n/useLang.ts'

// L'écran « Mon dossier » du patient : il lit son dossier et peut y ajouter ses propres entrées.
export default function PatientRecordPage() {
  const { t } = useLang()
  const [records, setRecords] = useState<MedicalRecord[] | null>(null)
  const [error, setError] = useState('')

  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  function load() {
    listRecords()
      .then(setRecords)
      .catch(() => setError(GENERIC_ERROR)) // jamais le détail de l'erreur
  }

  useEffect(load, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    try {
      await addRecord(title.trim(), details.trim())
      setTitle('')
      setDetails('')
      setFormError('')
      setNotice('Entrée ajoutée à votre dossier.')
      load()
    } catch {
      setFormError(GENERIC_ERROR)
    }
  }

  return (
    <>
      <h1>{t('Mon dossier')}</h1>
      <Note title="Votre dossier">Vous pouvez ajouter vos propres entrées. Vos médecins ajoutent les leurs, et personne ne peut modifier une entrée existante.</Note>

      {error && <Message kind="error">{error}</Message>}
      {!error && records === null && <Message kind="loading">Chargement…</Message>}
      {records && <RecordList records={records} />}

      <section className="card" aria-labelledby="add-entry-title">
        <h2 id="add-entry-title">{t('Ajouter une entrée')}</h2>
        {formError && <Message kind="error">{formError}</Message>}
        {notice && <Message kind="success">{notice}</Message>}
        <form onSubmit={handleSubmit}>
          <TextField label="Titre" maxLength={MAX_TITLE} value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="field">
            <label htmlFor="own-record-details">{t('Détails')}</label>
            <textarea id="own-record-details" maxLength={MAX_DETAILS} rows={4} value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>
          <button type="submit">{t('Ajouter à mon dossier')}</button>
        </form>
      </section>
    </>
  )
}
