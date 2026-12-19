import { useState } from 'react'
import { listAccounts, updateAccount, type Account } from '../api/admin.ts'
import { GENERIC_ERROR } from '../api/client.ts'
import { ROLE_LABELS, type Role } from '../auth/screens.ts'
import Message from '../components/Message.tsx'
import Note from '../components/Note.tsx'
import Status from '../components/Status.tsx'
import Table from '../components/Table.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

const ROLES = Object.keys(ROLE_LABELS) as Role[]

// L'écran « Comptes et rôles » de l'administrateur : changer un rôle, activer ou désactiver.
export default function AdminAccountsPage() {
  const { t } = useLang()
  const { data, error, reload } = useLoad(listAccounts)
  const [actionError, setActionError] = useState('')

  async function change(id: number, changes: Partial<Pick<Account, 'role' | 'active'>>) {
    try {
      await updateAccount(id, changes)
      setActionError('')
      reload()
    } catch {
      setActionError(GENERIC_ERROR)
    }
  }

  return (
    <>
      <h1>{t('Comptes et rôles')}</h1>
      <Note title="Rôles">Seul l'administrateur peut changer un rôle. Le serveur refuse cette action aux autres.</Note>

      {(error || actionError) && <Message kind="error">{error || actionError}</Message>}
      {!error && data === null && <Message kind="loading">Chargement…</Message>}
      {data && (
        <Table
          caption="Liste des comptes"
          columns={['Nom', 'Adresse e-mail', 'Rôle', 'Statut', 'Action']}
          rows={data.map((account) => [
            account.name,
            account.email,
            <select
              key="role"
              value={account.role}
              aria-label={t('Rôle de {name}', { name: account.name })}
              onChange={(e) => change(account.id, { role: e.target.value as Role })}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {t(ROLE_LABELS[role])}
                </option>
              ))}
            </select>,
            <Status key="status" label={account.active ? 'Actif' : 'Désactivé'} />,
            <button
              key="toggle"
              type="button"
              className="small"
              aria-label={t(account.active ? 'Désactiver le compte de {name}' : 'Activer le compte de {name}', { name: account.name })}
              onClick={() => change(account.id, { active: !account.active })}
            >
              {account.active ? t('Désactiver') : t('Activer')}
            </button>,
          ])}
          emptyText="Aucun compte."
        />
      )}
    </>
  )
}
