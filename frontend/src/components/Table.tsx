import type { ReactNode } from 'react'
import { useLang } from '../i18n/useLang.ts'
import Message from './Message.tsx'

type Props = {
  caption: string
  columns: string[]
  rows: ReactNode[][] // chaque case : du texte, ou un bouton
  mutedRows?: boolean[] // true = ligne grisée (par exemple un rendez-vous annulé)
  emptyText: string
}

// Un tableau simple. Le texte passe par React, qui l'échappe :
// un script glissé dans une donnée ne s'exécute pas.
export default function Table({ caption, columns, rows, mutedRows = [], emptyText }: Props) {
  const { t } = useLang()
  if (rows.length === 0) return <Message kind="empty">{emptyText}</Message>

  return (
    <div className="table-card" role="region" aria-label={t(caption)} tabIndex={0}>
      <table>
        <caption>{t(caption)}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {t(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className={mutedRows[index] ? 'muted-row' : undefined}>
              {row.map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
