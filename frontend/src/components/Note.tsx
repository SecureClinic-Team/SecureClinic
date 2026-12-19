import type { ReactNode } from 'react'
import { useLang } from '../i18n/useLang.ts'

// Une remarque dans une carte sobre : une icône « i », un titre court et le texte.
// L'icône est décorative (aria-hidden) : le texte seul suffit aux lecteurs d'écran.
export default function Note({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useLang()
  return (
    <aside className="note">
      <svg className="note-icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
        <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <rect x="9.1" y="8.6" width="1.8" height="5.4" rx="0.9" fill="currentColor" />
        <circle cx="10" cy="6.2" r="1.1" fill="currentColor" />
      </svg>
      <div>
        <strong>{t(title)}</strong>
        <p>{typeof children === 'string' ? t(children) : children}</p>
      </div>
    </aside>
  )
}
