import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import AuthLayout from '../components/AuthLayout.tsx'
import TextField from '../components/TextField.tsx'

const MIN_PASSWORD_LENGTH = 12

// Inscription réservée aux patients : aucun champ de rôle, le serveur l'impose.
// Ces contrôles aident l'utilisateur. L'API doit les refaire de son côté.
export default function RegisterPage() {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [notice, setNotice] = useState('')
  const mismatch = confirmation !== '' && confirmation !== password

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password !== confirmation) return
    // TODO : appeler l'API Laravel et afficher une réponse neutre
    // (ne jamais révéler si l'adresse e-mail existe déjà).
    setNotice("L'inscription n'est pas encore disponible")
  }

  return (
    <AuthLayout title="Créer un compte" intro="Réservé aux patients">
      <form onSubmit={handleSubmit}>
        <TextField label="Nom complet" type="text" name="name" autoComplete="name" />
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
          autoComplete="email"
        />
        <TextField
          label="Mot de passe"
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint={`${MIN_PASSWORD_LENGTH} caractères minimum`}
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
            Les deux mots de passe sont différents
          </p>
        )}
        <button type="submit">Créer mon compte</button>
        <p className="notice" role="status">
          {notice}
        </p>
      </form>
      <p className="switch">
        Déjà inscrit ? <Link to="/connexion">Se connecter</Link>
      </p>
    </AuthLayout>
  )
}
