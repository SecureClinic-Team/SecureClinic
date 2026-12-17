import type { MedicalRecord } from '../api/records.ts'
import Message from './Message.tsx'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' })

// La liste des entrées d'un dossier. Chaque entrée s'ouvre avec <details>,
// un élément du navigateur : il marche au clavier sans code en plus.
// Le texte passe par React, qui l'échappe : un script glissé dans un
// dossier s'affiche comme du texte et ne s'exécute pas.
export default function RecordList({ records }: { records: MedicalRecord[] }) {
  if (records.length === 0) {
    return <Message kind="empty">Votre dossier ne contient encore aucune entrée.</Message>
  }

  return (
    <ul className="record-list">
      {records.map((record) => (
        <li key={record.id}>
          <details>
            <summary>
              <span className="record-title">{record.title}</span>
              <span className="record-date">{dateFormat.format(new Date(record.created_at))}</span>
            </summary>
            <p>{record.details ?? 'Aucun détail.'}</p>
          </details>
        </li>
      ))}
    </ul>
  )
}
