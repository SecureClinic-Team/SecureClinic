import type { ReactNode } from 'react'
import { useLang } from '../i18n/useLang.ts'

// Un message d'état pour un écran : chargement, liste vide ou erreur.
type Props = {
  kind: 'loading' | 'empty' | 'error'
  children: ReactNode
}

export default function Message({ kind, children }: Props) {
  // Une erreur est annoncée tout de suite aux lecteurs d'écran.
  const { t } = useLang()
  const role = kind === 'error' ? 'alert' : 'status'
  return (
    <p className={`message ${kind}`} role={role}>
      {typeof children === 'string' ? t(children) : children}
    </p>
  )
}
