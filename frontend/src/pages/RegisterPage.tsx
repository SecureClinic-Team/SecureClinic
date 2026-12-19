import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { register } from '../api/auth.ts'
import { homePathOf } from '../auth/screens.ts'
import { useAuth } from '../auth/useAuth.ts'
import AuthLayout from '../components/AuthLayout.tsx'
import EmailField from '../components/EmailField.tsx'
import TextField from '../components/TextField.tsx'
import { useLang } from '../i18n/useLang.ts'

const MIN_PASSWORD_LENGTH = 12

// Inscription réservée aux patients : aucun champ de rôle, le serveur l'impose.
// Ces contrôles aident l'utilisateur. L'API doit les refaire de son côté.
export default function RegisterPage() {
  const { t } = useLang()
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const mismatch = confirmation !== '' && confirmation !== password

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password !== confirmation) return
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const user = await register(String(form.get('name')), String(form.get('email')), password, confirmation)
      signIn(user)
      navigate(homePathOf(user.role))
    } catch {
      // Un seul message pour toutes les causes : on ne dit jamais
      // si l'adresse e-mail existe déjà.
      setError('Inscription impossible. Vérifiez vos informations, ou connectez-vous si vous avez déjà un compte.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Créer un compte" intro="Réservé aux patients">
      <form onSubmit={handleSubmit}>
        <TextField label="Nom complet" type="text" name="name" autoComplete="name" />
        <EmailField label="Adresse e-mail" name="email" autoComplete="email" />
        <TextField
          label="Mot de passe"
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint={t('{n} caractères minimum, avec majuscule, minuscule, chiffre et symbole', { n: MIN_PASSWORD_LENGTH })}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          label="Confirmer le mot de passe"
          type="password"
          name="password_confirmation"
          autoComplete="new-password"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          aria-invalid={mismatch}
        />
        {mismatch && (
          <p className="error" role="alert">
            {t('Les deux mots de passe sont différents')}
          </p>
        )}
        <button type="submit" disabled={busy}>
          {t('Créer mon compte')}
        </button>
        {error && (
          <p className="error" role="alert">
            {t(error)}
          </p>
        )}
      </form>
      <p className="switch">
        {t('Déjà inscrit ?')} <Link to="/connexion">{t('Se connecter')}</Link>
      </p>
    </AuthLayout>
  )
}
