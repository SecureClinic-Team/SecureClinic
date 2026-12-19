import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import AuthLayout from '../components/AuthLayout.tsx'
import DevSignIn from '../components/DevSignIn.tsx'
import EmailField from '../components/EmailField.tsx'
import TextField from '../components/TextField.tsx'
import { useLang } from '../i18n/useLang.ts'

export default function LoginPage() {
  const { t } = useLang()
  const [notice, setNotice] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // TODO : appeler l'API Laravel. En cas d'échec, afficher un message
    // générique (« Identifiants incorrects »), sans dire quel champ est faux.
    setNotice(t("La connexion n'est pas encore disponible"))
  }

  return (
    <AuthLayout title="Connexion" intro="Accédez à votre espace">
      <form onSubmit={handleSubmit}>
        <EmailField label="Adresse e-mail" name="email" autoComplete="username" />
        <TextField
          label="Mot de passe"
          type="password"
          name="password"
          autoComplete="current-password"
        />
        <button type="submit">{t('Se connecter')}</button>
        <p className="notice" role="status">
          {notice}
        </p>
      </form>
      <p className="switch">
        {t('Nouveau patient ?')} <Link to="/inscription">{t('Créer un compte')}</Link>
      </p>
      {/* Vrai seulement en développement : absent du site de production */}
      {import.meta.env.DEV && <DevSignIn />}
    </AuthLayout>
  )
}
