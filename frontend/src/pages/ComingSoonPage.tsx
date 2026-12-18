import Message from '../components/Message.tsx'
import { useLang } from '../i18n/useLang.ts'

// Écran pas encore développé : il montre seulement son titre.
export default function ComingSoonPage({ title }: { title: string }) {
  const { t } = useLang()
  return (
    <>
      <h1>{t(title)}</h1>
      <Message kind="empty">Cet écran sera bientôt disponible.</Message>
    </>
  )
}
