import type { ReactNode } from 'react'
import Message from './Message.tsx'

type Props = {
  caption: string
  columns: string[]
  rows: ReactNode[][] // chaque case : du texte, ou un bouton
  emptyText: string
}

// Un tableau simple. Le texte passe par React, qui l'échappe :
// un script glissé dans une donnée ne s'exécute pas.
export default function Table({ caption, columns, rows, emptyText }: Props) {
  if (rows.length === 0) return <Message kind="empty">{emptyText}</Message>

  return (
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            {row.map((cell, i) => (
              <td key={i}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
