import type { ReactNode } from 'react'

// Un message d'état pour un écran : chargement, liste vide ou erreur.
type Props = {
  kind: 'loading' | 'empty' | 'error'
  children: ReactNode
}

export default function Message({ kind, children }: Props) {
  // Une erreur est annoncée tout de suite aux lecteurs d'écran.
  const role = kind === 'error' ? 'alert' : 'status'
  return (
    <p className={`message ${kind}`} role={role}>
      {children}
    </p>
  )
}
