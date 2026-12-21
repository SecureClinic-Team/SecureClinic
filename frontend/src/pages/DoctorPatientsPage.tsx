import { useState, type FormEvent } from 'react'
import { GENERIC_ERROR } from '../api/client.ts'
import { MAX_DETAILS, MAX_TITLE, addPatientRecord, listPatientRecords, listPatients, type Patient } from '../api/patients.ts'
import {
  MAX_INSTRUCTIONS,
  MAX_MEDICATION,
  addPrescription,
  downloadPrescriptionPdf,
  isValidPdf,
  listPatientPrescriptions,
} from '../api/prescriptions.ts'
import Message from '../components/Message.tsx'
import RecordList from '../components/RecordList.tsx'
import Table from '../components/Table.tsx'
import saveFile from '../components/saveFile.ts'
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
  const [recordNotice, setRecordNotice] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRecordNotice('')
    try {
      await addPatientRecord(patient.id, title.trim(), details.trim())
      setTitle('')
      setDetails('')
      setFormError('')
      setRecordNotice('Entrée ajoutée au dossier.')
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
      {recordNotice && <Message kind="success">{recordNotice}</Message>}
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

// Le formulaire pour envoyer une ordonnance au patient : médicament, instructions et fichier PDF.
function PrescriptionForm({ patient }: { patient: Patient }) {
  const { t, formatDate } = useLang()
  const { data, error: loadError, reload } = useLoad(() => listPatientPrescriptions(patient.id))
  const [medication, setMedication] = useState('')
  const [instructions, setInstructions] = useState('')
  const [pdf, setPdf] = useState<File | null>(null)
  const [fileKey, setFileKey] = useState(0) // change à chaque envoi : vide le champ fichier
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleDownload(id: number) {
    try {
      saveFile(await downloadPrescriptionPdf(id), `ordonnance-${id}.pdf`)
      setError('')
    } catch {
      setError(GENERIC_ERROR)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    if (!pdf || !isValidPdf(pdf)) {
      setError('Choisissez un fichier PDF de 5 Mo maximum.')
      return
    }
    try {
      await addPrescription(patient.id, medication.trim(), instructions.trim(), pdf)
      setMedication('')
      setInstructions('')
      setPdf(null)
      setFileKey(fileKey + 1)
      setError('')
      setNotice('Ordonnance ajoutée.')
      reload()
    } catch {
      setError(GENERIC_ERROR)
    }
  }

  return (
    <section className="card" aria-labelledby="prescription-title">
      <h2 id="prescription-title">{t('Ordonnances')}</h2>
      {(error || loadError) && <Message kind="error">{error || loadError}</Message>}
      {!loadError && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <Table
          caption="Ordonnances du patient"
          columns={['Date', 'Médicament', 'Posologie', 'PDF']}
          rows={data.map((p) => [
            formatDate(p.issuedAt),
            p.medication,
            p.instructions,
            <button
              key="pdf"
              type="button"
              className="small"
              aria-label={t("Télécharger l'ordonnance du {date}", { date: formatDate(p.issuedAt) })}
              onClick={() => handleDownload(p.id)}
            >
              {t('Télécharger')}
            </button>,
          ])}
          emptyText="Ce patient n'a aucune ordonnance."
        />
      )}

      <h3>{t('Ajouter une ordonnance (PDF)')}</h3>
      {notice && <Message kind="success">{notice}</Message>}
      <form onSubmit={handleSubmit}>
        <TextField label="Médicament" maxLength={MAX_MEDICATION} value={medication} onChange={(e) => setMedication(e.target.value)} />
        <div className="field">
          <label htmlFor="prescription-instructions">{t('Instructions')}</label>
          <textarea
            id="prescription-instructions"
            required
            maxLength={MAX_INSTRUCTIONS}
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="prescription-pdf">{t('Fichier PDF (5 Mo maximum)')}</label>
          <input
            key={fileKey}
            id="prescription-pdf"
            type="file"
            accept="application/pdf"
            required
            onChange={(e) => setPdf(e.target.files?.[0] ?? null)}
          />
        </div>
        <button type="submit">{t("Ajouter l'ordonnance")}</button>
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
      {selected && <PrescriptionForm key={`rx-${selected.id}`} patient={selected} />}
    </>
  )
}
