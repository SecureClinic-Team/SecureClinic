import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/useAuth.ts'
import { ROLE_LABELS, screensOf } from '../auth/screens.ts'
import { useLang } from '../i18n/useLang.ts'
import LangSwitch from './LangSwitch.tsx'
import PillNav from './PillNav.tsx'
import ThemeToggle from './ThemeToggle.tsx'

// Le logo : une croix de clinique, avec un point rouge de décor.
function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="7" fill="var(--panel)" />
      <path d="M12 6.5v11M6.5 12h11" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="18.5" cy="5.5" r="2.2" fill="var(--highlight)" />
    </svg>
  )
}

// La page de l'application une fois connecté : barre en haut, écran dessous.
// Le menu ne montre que les écrans du rôle de l'utilisateur.
export default function AppLayout() {
  const { user, signOut } = useAuth()
  const { t } = useLang()
  const [menuOpen, setMenuOpen] = useState(false)

  // Sur petit écran, le menu se ferme avec Échap (ou quand on clique un écran).
  useEffect(() => {
    if (!menuOpen) return
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])

  if (!user) return null
  const screens = screensOf(user.role)

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand-link" aria-label="SecureClinic">
            <Logo />
            <span className="brand">SecureClinic</span>
          </NavLink>

          <div className="desktop-only">
            <PillNav items={screens} />
          </div>

          <div className="topbar-user">
            <div className="user-text">
              <p>{user.name}</p>
              <p className="hint">{t(ROLE_LABELS[user.role])}</p>
            </div>
            <LangSwitch />
            <ThemeToggle />
            <button type="button" className="small" onClick={signOut}>
              {t('Se déconnecter')}
            </button>
            <button
              type="button"
              className="small menu-button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {t('Menu')}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav id="mobile-menu" aria-label={t('Menu mobile')} className="mobile-menu">
            {screens.map((screen) => (
              <NavLink key={screen.path} to={screen.path} onClick={() => setMenuOpen(false)}>
                {t(screen.label)}
              </NavLink>
            ))}
            <button type="button" className="small" onClick={signOut}>
              {t('Se déconnecter')}
            </button>
          </nav>
        )}
      </header>

      <main className="app-content">
        <Outlet />
      </main>
    </div>
  )
}
