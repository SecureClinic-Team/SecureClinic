import { useState } from 'react'
import { listAuditEvents } from '../api/admin.ts'
import Message from '../components/Message.tsx'
import Status from '../components/Status.tsx'
import Table from '../components/Table.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// L'écran « Journal d'audit » de l'administrateur : lecture seule, avec un filtre.
// Le journal n'a ni bouton modifier ni bouton supprimer : il ne doit pas être falsifiable.
export default function AdminAuditPage() {
  const { t, formatDateTime } = useLang()
  const { data, error } = useLoad(listAuditEvents)
  const [filter, setFilter] = useState<'all' | 'failure'>('all')

  const shown = (data ?? []).filter((event) => filter === 'all' || event.result === 'failure')

  return (
    <>
      <h1>{t('Journal d\'audit')}</h1>

      {error && <Message kind="error">{error}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <>
          <div className="field filter">
            <label htmlFor="audit-filter">{t('Afficher')}</label>
            <select id="audit-filter" value={filter} onChange={(e) => setFilter(e.target.value as 'all' | 'failure')}>
              <option value="all">{t('Tous les événements')}</option>
              <option value="failure">{t('Les échecs seulement')}</option>
            </select>
          </div>
          <Table
            caption="Événements du journal"
            columns={['Date', 'Utilisateur', 'Action', 'Résultat']}
            rows={shown.map((e) => [
              formatDateTime(e.at),
              t('Utilisateur n° {id}', { id: String(e.actorId) }),
              t(e.action),
              <Status key="result" label={e.result === 'success' ? 'Réussi' : 'Échec'} />,
            ])}
            emptyText="Aucun événement."
          />
        </>
      )}
    </>
  )
}
