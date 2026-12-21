import type { ReactNode } from 'react'
import { useLang } from '../i18n/useLang.ts'

// Un message d'état pour un écran : chargement, liste vide, erreur ou succès (coche verte).
type Props = {
  kind: 'loading' | 'empty' | 'error' | 'success'
  children: ReactNode
}

export default function Message({ kind, children }: Props) {
  // Une erreur est annoncée tout de suite aux lecteurs d'écran.
  const { t } = useLang()
  const role = kind === 'error' ? 'alert' : 'status'
  return (
    <p className={`message ${kind}`} role={role}>
      {kind === 'success' && (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M7.5 12.5l3 3 6-6.5" />
        </svg>
      )}
      {typeof children === 'string' ? t(children) : children}
    </p>
  )
}
