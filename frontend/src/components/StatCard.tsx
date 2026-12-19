import { useLang } from '../i18n/useLang.ts'

// Une carte avec un chiffre et son libellé, pour les tableaux de bord.
export default function StatCard({ label, value, note }: { label: string; value: string; note?: string }) {
  const { t } = useLang()
  return (
    <div className="stat-card">
      <dt>{t(label)}</dt>
      <dd className="stat-value">{value}</dd>
      {note && <dd className="stat-note">{t(note)}</dd>}
    </div>
  )
}
