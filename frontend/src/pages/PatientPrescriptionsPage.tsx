import { useState } from 'react'
import { GENERIC_ERROR } from '../api/client.ts'
import { downloadPrescriptionPdf, listPrescriptions } from '../api/prescriptions.ts'
import Message from '../components/Message.tsx'
import Table from '../components/Table.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// Enregistre le fichier reçu : un lien temporaire, supprimé juste après.
// Le nom ne contient aucune donnée personnelle.
function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

// L'écran « Mes ordonnances » du patient : lecture et téléchargement, sans modification.
export default function PatientPrescriptionsPage() {
  const { t, formatDate } = useLang()
  const { data, error } = useLoad(listPrescriptions)
  const [downloadError, setDownloadError] = useState('')

  async function handleDownload(id: number) {
    try {
      saveFile(await downloadPrescriptionPdf(id), `ordonnance-${id}.pdf`)
      setDownloadError('')
    } catch {
      setDownloadError(GENERIC_ERROR)
    }
  }

  return (
    <>
      <h1>{t('Mes ordonnances')}</h1>

      {(error || downloadError) && <Message kind="error">{error || downloadError}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <Table
          caption="Liste de mes ordonnances"
          columns={['Date', 'Médecin', 'Médicament', 'Posologie', 'PDF']}
          rows={data.map((p) => [
            formatDate(p.issuedAt),
            p.doctor,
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
          emptyText="Vous n'avez aucune ordonnance."
        />
      )}
    </>
  )
}
