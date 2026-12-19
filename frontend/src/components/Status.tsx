// Un statut avec une petite pastille de couleur. La couleur aide, mais le mot
// reste toujours écrit : on ne dépend jamais de la couleur seule.
import { useLang } from '../i18n/useLang.ts'

const TONES: Record<string, 'info' | 'good' | 'bad' | 'neutral'> = {
  'À venir': 'info',
  Passé: 'neutral',
  Annulé: 'bad',
  Réussi: 'good',
  Échec: 'bad',
  Actif: 'good',
  Désactivé: 'neutral',
  Verrouillé: 'bad',
}

export default function Status({ label }: { label: string }) {
  const { t } = useLang()
  return (
    <span className="status">
      <span className={`dot dot-${TONES[label] ?? 'neutral'}`} aria-hidden="true" />
      {t(label)}
    </span>
  )
}
