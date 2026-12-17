import { useEffect, useState } from 'react'
import { GENERIC_ERROR } from '../api/client.ts'
import { listRecords, type MedicalRecord } from '../api/records.ts'
import Message from '../components/Message.tsx'
import RecordList from '../components/RecordList.tsx'

// L'écran « Mon dossier » du patient : il lit son dossier, sans pouvoir le modifier.
export default function PatientRecordPage() {
  const [records, setRecords] = useState<MedicalRecord[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listRecords()
      .then(setRecords)
      .catch(() => setError(GENERIC_ERROR)) // jamais le détail de l'erreur
  }, [])

  return (
    <>
      <h1>Mon dossier</h1>
      <p className="intro">Consultation seule : seuls vos médecins peuvent modifier votre dossier.</p>

      {error && <Message kind="error">{error}</Message>}
      {!error && records === null && <Message kind="loading">Chargement…</Message>}
      {records && <RecordList records={records} />}
    </>
  )
}
