import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import AuthLayout from '../components/AuthLayout.tsx'
import EmailField from '../components/EmailField.tsx'
import TextField from '../components/TextField.tsx'
import { useLang } from '../i18n/useLang.ts'

const MIN_PASSWORD_LENGTH = 12

// Inscription réservée aux patients : aucun champ de rôle, le serveur l'impose.
// Ces contrôles aident l'utilisateur. L'API doit les refaire de son côté.
export default function RegisterPage() {
  const { t } = useLang()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [notice, setNotice] = useState('')
  const mismatch = confirmation !== '' && confirmation !== password

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password !== confirmation) return
    // TODO : appeler l'API Laravel et afficher une réponse neutre
    // (ne jamais révéler si l'adresse e-mail existe déjà).
    setNotice(t("L'inscription n'est pas encore disponible"))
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
          hint={t('{n} caractères minimum', { n: MIN_PASSWORD_LENGTH })}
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
        <button type="submit">{t('Créer mon compte')}</button>
        <p className="notice" role="status">
          {notice}
        </p>
      </form>
      <p className="switch">
        {t('Déjà inscrit ?')} <Link to="/connexion">{t('Se connecter')}</Link>
      </p>
    </AuthLayout>
  )
}
