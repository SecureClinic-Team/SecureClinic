import { Link } from 'react-router'

// Affichée quand un rôle ouvre l'écran d'un autre rôle.
// On ne donne aucun détail sur ce qui existe derrière.
export default function ForbiddenPage() {
  return (
    <main className="simple-page">
      <h1>Accès refusé</h1>
      <p className="intro">Vous n'avez pas le droit d'ouvrir cette page.</p>
      <Link to="/">Retour à l'accueil</Link>
    </main>
  )
}
