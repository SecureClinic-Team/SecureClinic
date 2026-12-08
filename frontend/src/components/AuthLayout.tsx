import type { ReactNode } from 'react'

type Props = {
  title: string
  intro: string
  children: ReactNode
}

export default function AuthLayout({ title, intro, children }: Props) {
  return (
    <div className="auth">
      <main className="auth-form">
        <p className="brand">SecureClinic</p>
        <div className="auth-content">
          <h1>{title}</h1>
          <p className="intro">{intro}</p>
          {children}
        </div>
      </main>

      {/* Illustration : exemple fictif, aucune donnée réelle */}
      <aside className="auth-aside" aria-hidden="true">
        <div className="slip">
          <p className="slip-label">Rendez-vous confirmé</p>
          <p className="slip-time">09:30</p>
          <p className="slip-date">Mardi 12 janvier</p>
          <dl>
            <dt>Médecin</dt>
            <dd>Dr Exemple</dd>
            <dt>Motif</dt>
            <dd>Consultation de suivi</dd>
          </dl>
        </div>
        <p className="aside-text">Vos rendez-vous et votre dossier au même endroit</p>
      </aside>
    </div>
  )
}
