import { useState } from 'react'
import { changeRole, forceMfa, listAccounts, resetPassword, unlockAccount } from '../api/accounts.ts'
import { GENERIC_ERROR } from '../api/client.ts'
import { ROLE_LABELS, type Role } from '../auth/screens.ts'
import Message from '../components/Message.tsx'
import Note from '../components/Note.tsx'
import Status from '../components/Status.tsx'
import Table from '../components/Table.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

const ROLES = Object.keys(ROLE_LABELS) as Role[]

// L'écran « Comptes et rôles » de l'administrateur : changer un rôle, débloquer un compte,
// remettre le MFA à zéro (personnel) ou donner un mot de passe temporaire.
export default function AdminAccountsPage() {
  const { t } = useLang()
  const { data, error, reload } = useLoad(listAccounts)
  const [actionError, setActionError] = useState('')
  const [temporary, setTemporary] = useState<{ name: string; password: string } | null>(null)

  async function run(action: () => Promise<void>) {
    setTemporary(null) // le mot de passe temporaire ne reste affiché que jusqu'à l'action suivante
    try {
      await action()
      setActionError('')
    } catch {
      setActionError(GENERIC_ERROR)
    }
    reload() // on relit toujours : l'écran montre ce que le serveur a vraiment gardé
  }

  // Les actions sensibles demandent une confirmation avant d'appeler le serveur.
  function confirmThen(question: string, action: () => Promise<void>) {
    if (window.confirm(question)) run(action)
  }

  async function giveTemporaryPassword(id: number, name: string) {
    const password = await resetPassword(id)
    setTemporary({ name, password })
  }

  return (
    <>
      <h1>{t('Comptes et rôles')}</h1>
      <Note title="Rôles">Seul l'administrateur peut changer un rôle. Le serveur refuse cette action aux autres.</Note>

      {temporary && (
        <Note title="Mot de passe temporaire">
          <>
            {t('Pour {name} :', { name: temporary.name })} <code>{temporary.password}</code>{' '}
            {t("À transmettre de vive voix. Il n'est affiché qu'une fois et doit être changé à la prochaine connexion.")}
          </>
        </Note>
      )}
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
            <div key="actions" className="row-actions">
              {account.locked && (
                <button
                  type="button"
                  className="small"
                  aria-label={t('Débloquer le compte de {name}', { name: account.name })}
                  onClick={() => run(() => unlockAccount(account.id))}
                >
                  {t('Débloquer')}
                </button>
              )}
              {account.role !== 'patient' && (
                <button
                  type="button"
                  className="small"
                  aria-label={t('Réinitialiser le MFA de {name}', { name: account.name })}
                  onClick={() =>
                    confirmThen(t('Réinitialiser le MFA de {name} ? Il devra le configurer à nouveau.', { name: account.name }), () =>
                      forceMfa(account.id),
                    )
                  }
                >
                  {t('Réinitialiser le MFA')}
                </button>
              )}
              <button
                type="button"
                className="small"
                aria-label={t('Nouveau mot de passe pour {name}', { name: account.name })}
                onClick={() =>
                  confirmThen(t('Remplacer le mot de passe de {name} par un mot de passe temporaire ?', { name: account.name }), () =>
                    giveTemporaryPassword(account.id, account.name),
                  )
                }
              >
                {t('Nouveau mot de passe')}
              </button>
            </div>,
          ])}
          emptyText="Aucun compte."
        />
      )}
    </>
  )
}
