import type { ReactNode } from 'react'
import LangSwitch from './LangSwitch.tsx'
import ThemeToggle from './ThemeToggle.tsx'
import { useLang } from '../i18n/useLang.ts'

// Décalage de chaque créneau, pour que l'agenda se remplisse dans le désordre
const SLOT_DELAYS = [0, 1.2, 0.4, 2, 1.6, 0.8, 2.4, 0.2, 2.2, 1, 1.8, 0.6, 0.9, 2.6, 0.3, 1.4]
const BOOKED_SLOT = 5

type Props = {
  title: string
  intro: string
  children: ReactNode
}

export default function AuthLayout({ title, intro, children }: Props) {
  const { t } = useLang()
  return (
    <div className="auth">
      <main className="auth-form">
        <div className="auth-top">
          <p className="brand">SecureClinic</p>
          <div className="auth-tools">
            <LangSwitch />
            <ThemeToggle />
          </div>
        </div>
        <div className="auth-content">
          <h1>{t(title)}</h1>
          <p className="intro">{t(intro)}</p>
          {children}
        </div>
      </main>

      {/* Panneau de présentation. L'agenda est décoratif : aucune donnée réelle. */}
      <aside className="auth-aside">
        <p className="promo-title">{t('Votre rendez-vous, en un créneau.')}</p>
        <div className="agenda" aria-hidden="true">
          {SLOT_DELAYS.map((delay, index) => (
            <span
              key={index}
              className={index === BOOKED_SLOT ? 'slot booked' : 'slot'}
              style={{ animationDelay: `${delay}s` }}
            />
          ))}
        </div>
        <div className="promo-cards">
          <div className="promo-card">
            <p>{t('Rendez-vous')}</p>
            <p>{t('Choisissez votre médecin et un créneau libre')}</p>
          </div>
          <div className="promo-card">
            <p>{t('Dossier')}</p>
            <p>{t('Retrouvez votre dossier et vos ordonnances')}</p>
          </div>
          <div className="promo-card">
            <p>{t('Accès')}</p>
            <p>{t('Un accès réservé selon votre rôle')}</p>
          </div>
        </div>
      </aside>
    </div>
  )
}
