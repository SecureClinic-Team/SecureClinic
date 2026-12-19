import { Link } from 'react-router'
import { useLang } from '../i18n/useLang.ts'

// Affichée quand un rôle ouvre l'écran d'un autre rôle.
// On ne donne aucun détail sur ce qui existe derrière.
export default function ForbiddenPage() {
  const { t } = useLang()
  return (
    <main className="simple-page">
      <h1>{t('Accès refusé')}</h1>
      <p className="intro">{t("Vous n'avez pas le droit d'ouvrir cette page.")}</p>
      <Link to="/">{t("Retour à l'accueil")}</Link>
    </main>
  )
}
