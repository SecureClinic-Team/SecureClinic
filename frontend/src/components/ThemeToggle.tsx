import { useState } from 'react'
import { currentTheme, switchTheme } from '../theme.ts'
import { useLang } from '../i18n/useLang.ts'

// Bouton lune / soleil. L'icône est décorative : le libellé dit ce que fait le bouton.
export default function ThemeToggle() {
  const [theme, setTheme] = useState(currentTheme)
  const dark = theme === 'dark'
  const { t } = useLang()

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={dark ? t('Passer au thème clair') : t('Passer au thème sombre')}
      onClick={(event) => setTheme(switchTheme(event.currentTarget))}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        )}
      </svg>
    </button>
  )
}
