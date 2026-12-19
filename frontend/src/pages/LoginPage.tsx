import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { login } from '../api/auth.ts'
import { homePathOf } from '../auth/screens.ts'
import { useAuth } from '../auth/useAuth.ts'
import AuthLayout from '../components/AuthLayout.tsx'
import DevSignIn from '../components/DevSignIn.tsx'
import MfaSetup from '../components/MfaSetup.tsx'
import EmailField from '../components/EmailField.tsx'
import TextField from '../components/TextField.tsx'
import { useLang } from '../i18n/useLang.ts'

export default function LoginPage() {
  const { t } = useLang()
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [needsCode, setNeedsCode] = useState(false) // le serveur a demandé le code MFA
  const [settingUp, setSettingUp] = useState(false) // le personnel doit activer son MFA
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await login(
        String(form.get('email')),
        String(form.get('password')),
        String(form.get('mfa_code') ?? ''),
      )
      if (result.step === 'signed-in') {
        signIn(result.user)
        navigate(homePathOf(result.user.role))
      } else if (result.step === 'mfa-code') {
        setNeedsCode(true)
      } else {
        setSettingUp(true)
      }
    } catch {
      // Un seul message, quelle que soit la cause : on ne dit pas quel champ est faux.
      setError('Connexion impossible. Vérifiez vos informations puis réessayez.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Connexion" intro="Accédez à votre espace">
      {settingUp && (
        <MfaSetup
          onDone={() => {
            setSettingUp(false)
            setNeedsCode(true)
            setNotice("L'authentification à deux facteurs est activée. Connectez-vous avec votre code.")
          }}
        />
      )}
      {/* Le formulaire reste dans la page (caché) pour garder l'e-mail et le mot de passe saisis */}
      <form onSubmit={handleSubmit} hidden={settingUp}>
        <EmailField label="Adresse e-mail" name="email" autoComplete="username" />
        <TextField
          label="Mot de passe"
          type="password"
          name="password"
          autoComplete="current-password"
        />
        {needsCode && (
          <TextField
            label="Code à 6 chiffres"
            type="text"
            name="mfa_code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            hint={t("Le code affiché par votre application d'authentification")}
          />
        )}
        <button type="submit" disabled={busy}>
          {t('Se connecter')}
        </button>
        {notice && (
          <p className="notice" role="status">
            {t(notice)}
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {t(error)}
          </p>
        )}
      </form>
      <p className="switch">
        {t('Nouveau patient ?')} <Link to="/inscription">{t('Créer un compte')}</Link>
      </p>
      {/* Vrai seulement en développement : absent du site de production */}
      {import.meta.env.DEV && <DevSignIn />}
    </AuthLayout>
  )
}
