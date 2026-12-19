import { getIndicators } from '../api/admin.ts'
import Message from '../components/Message.tsx'
import StatCard from '../components/StatCard.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// L'écran « Indicateurs de sécurité » de l'administrateur : quelques chiffres clés.
export default function AdminIndicatorsPage() {
  const { t } = useLang()
  const { data, error } = useLoad(getIndicators)

  return (
    <>
      <h1>{t('Indicateurs de sécurité')}</h1>

      {error && <Message kind="error">{error}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <dl className="stat-grid">
          <StatCard label="Connexions échouées" value={String(data.failedLogins24h)} note="sur les dernières 24 h" />
          <StatCard label="Comptes verrouillés" value={String(data.lockedAccounts)} />
          <StatCard label="Comptes avec double authentification" value={`${data.mfaCoverage} %`} />
          <StatCard label="Événements du journal" value={String(data.auditEvents24h)} note="sur les dernières 24 h" />
        </dl>
      )}
    </>
  )
}
