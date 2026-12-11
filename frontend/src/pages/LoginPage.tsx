import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import AuthLayout from '../components/AuthLayout.tsx'
import TextField from '../components/TextField.tsx'

export default function LoginPage() {
  const [notice, setNotice] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // TODO : appeler l'API Laravel. En cas d'échec, afficher un message
    // générique (« Identifiants incorrects »), sans dire quel champ est faux.
    setNotice("La connexion n'est pas encore disponible")
  }

  return (
    <AuthLayout title="Connexion" intro="Accédez à votre espace">
      <form onSubmit={handleSubmit}>
        <TextField
          label="Adresse e-mail"
          // type="text" : un champ "email" cache la position du curseur
          type="text"
          inputMode="email"
          pattern="[^@\s]+@[^@\s]+"
          title="Une adresse e-mail, par exemple nom@exemple.com"
          autoCapitalize="none"
          spellCheck={false}
          name="email"
          autoComplete="username"
        />
        <TextField
          label="Mot de passe"
          type="password"
          name="password"
          autoComplete="current-password"
        />
        <button type="submit">Se connecter</button>
        <p className="notice" role="status">
          {notice}
        </p>
      </form>
      <p className="switch">
        Nouveau patient ? <Link to="/inscription">Créer un compte</Link>
      </p>
    </AuthLayout>
  )
}
