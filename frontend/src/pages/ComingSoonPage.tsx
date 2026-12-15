import Message from '../components/Message.tsx'

// Écran pas encore développé : il montre seulement son titre.
export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <>
      <h1>{title}</h1>
      <Message kind="empty">Cet écran sera bientôt disponible.</Message>
    </>
  )
}
