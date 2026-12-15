import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main className="simple-page">
      <h1>Page introuvable</h1>
      <p className="intro">Cette adresse n'existe pas.</p>
      <Link to="/">Retour à l'accueil</Link>
    </main>
  )
}
