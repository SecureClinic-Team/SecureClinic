import { useEffect, useId, useState, type ReactNode } from 'react'
import { useLang } from '../i18n/useLang.ts'

// Une icône « ! » qui ouvre une fenêtre d'aide : l'explication longue reste cachée
// tant qu'on ne la demande pas. Échap, la croix ou un clic à côté la ferment.
export default function HelpPopup({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button type="button" className="help-button" aria-label={t("Afficher l'aide")} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M12 7.5v5.5" />
          <circle cx="12" cy="16.5" r="0.6" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <div className="popup-backdrop" onClick={() => setOpen(false)}>
          <div className="popup" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()}>
            <h2 id={titleId}>{t(title)}</h2>
            {children}
            <button type="button" className="small" autoFocus onClick={() => setOpen(false)}>
              {t('Fermer')}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
