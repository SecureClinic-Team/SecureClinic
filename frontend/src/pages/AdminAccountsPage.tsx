import { useState } from 'react'
import { changeRole, listAccounts, unlockAccount } from '../api/accounts.ts'
import { GENERIC_ERROR } from '../api/client.ts'
import { ROLE_LABELS, type Role } from '../auth/screens.ts'
import Message from '../components/Message.tsx'
import Note from '../components/Note.tsx'
import Status from '../components/Status.tsx'
import Table from '../components/Table.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

const ROLES = Object.keys(ROLE_LABELS) as Role[]

// L'écran « Comptes et rôles » de l'administrateur : changer un rôle, débloquer un compte.
export default function AdminAccountsPage() {
  const { t } = useLang()
  const { data, error, reload } = useLoad(listAccounts)
  const [actionError, setActionError] = useState('')

  async function run(action: () => Promise<void>) {
    try {
      await action()
      setActionError('')
    } catch {
      setActionError(GENERIC_ERROR)
    }
    reload() // on relit toujours : l'écran montre ce que le serveur a vraiment gardé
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
          columns={['Nom', 'Adresse e-mail', 'Rôle', 'MFA', 'Statut', 'Action']}
          rows={data.map((account) => [
            account.name,
            account.email,
            <select
              key="role"
              value={account.role}
              aria-label={t('Rôle de {name}', { name: account.name })}
              onChange={(e) => run(() => changeRole(account.id, e.target.value as Role))}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {t(ROLE_LABELS[role])}
                </option>
              ))}
            </select>,
            t(account.mfaEnabled ? 'Activé' : 'Non activé'),
            <Status key="status" label={account.locked ? 'Verrouillé' : 'Actif'} />,
            account.locked ? (
              <button
                key="unlock"
                type="button"
                className="small"
                aria-label={t('Débloquer le compte de {name}', { name: account.name })}
                onClick={() => run(() => unlockAccount(account.id))}
              >
                {t('Débloquer')}
              </button>
            ) : (
              '—'
            ),
          ])}
          emptyText="Aucun compte."
        />
      )}
    </>
  )
}
