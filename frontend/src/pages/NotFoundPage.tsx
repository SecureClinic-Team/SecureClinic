import { Link } from 'react-router'
import { useLang } from '../i18n/useLang.ts'

export default function NotFoundPage() {
  const { t } = useLang()
  return (
    <main className="simple-page">
      <h1>{t('Page introuvable')}</h1>
      <p className="intro">{t("Cette adresse n'existe pas.")}</p>
      <Link to="/">{t("Retour à l'accueil")}</Link>
    </main>
  )
}
