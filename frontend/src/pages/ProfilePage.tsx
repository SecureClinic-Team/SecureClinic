import { useState, type FormEvent } from 'react'
import { disableMfa } from '../api/auth.ts'
import { ApiError, GENERIC_ERROR } from '../api/client.ts'
import { MIN_PASSWORD_LENGTH, changePassword, getProfile, isStrongPassword } from '../api/profile.ts'
import { useAuth } from '../auth/useAuth.ts'
import Message from '../components/Message.tsx'
import MfaSetup from '../components/MfaSetup.tsx'
import TextField from '../components/TextField.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// L'écran « Mon profil », le même pour tous les rôles : ses informations et le changement de mot de passe.
// Le MFA facultatif du patient : l'activer, ou le désactiver avec un code valide.
// Le personnel ne le voit pas : son MFA est obligatoire, le serveur refuse de le désactiver.
function PatientMfa({ enabled, onChange }: { enabled: boolean; onChange: () => void }) {
  const { t } = useLang()
  const [error, setError] = useState('')

  async function handleDisable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code'))
    try {
      await disableMfa(code)
      setError('')
      onChange()
    } catch {
      setError('Code incorrect. Vérifiez le code affiché par votre application.')
    }
  }

  return (
    <section className="card" aria-labelledby="patient-mfa-title">
      <h2 id="patient-mfa-title">{t('Double authentification')}</h2>
      {enabled ? (
        <form onSubmit={handleDisable}>
          {error && <Message kind="error">{error}</Message>}
          <p>{t('Pour la désactiver, saisissez le code affiché par votre application.')}</p>
          <TextField label="Code à 6 chiffres" type="text" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} />
          <button type="submit">{t('Désactiver')}</button>
        </form>
      ) : (
        <MfaSetup optional onDone={onChange} />
      )}
    </section>
  )
}

export default function ProfilePage() {
  const { t } = useLang()
  const { user } = useAuth()
  const { data: profile, error: loadError, reload } = useLoad(getProfile)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    // Ces contrôles aident l'utilisateur. Le serveur doit refaire les mêmes.
    if (!isStrongPassword(next)) {
      setError(t('{n} caractères minimum, avec majuscule, minuscule, chiffre et symbole', { n: MIN_PASSWORD_LENGTH }))
      return
    }
    if (next !== confirm) {
      setError('Les deux mots de passe ne sont pas identiques.')
      return
    }
    if (next === current) {
      setError("Le nouveau mot de passe doit être différent de l'actuel.")
      return
    }
    setError('')
    try {
      await changePassword(current, next)
      setNotice('Mot de passe modifié.')
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (e) {
      // 422 : le serveur refuse le mot de passe (ancien incorrect, trop faible ou déjà utilisé).
      // On n'affiche jamais son message, seulement ce texte fixe.
      setError(e instanceof ApiError && e.status === 422 ? 'Mot de passe refusé. Vérifiez le mot de passe actuel et les règles indiquées.' : GENERIC_ERROR)
    }
  }

  return (
    <>
      <h1>{t('Mon profil')}</h1>

      {loadError && <Message kind="error">{loadError}</Message>}
      {!loadError && profile === null && <Message kind="loading">Chargement…</Message>}
      {profile && (
        <section className="card" aria-labelledby="info-title">
          <h2 id="info-title">{t('Mes informations')}</h2>
          <dl className="info-list">
            <dt>{t('Nom')}</dt>
            <dd>{profile.name}</dd>
            <dt>{t('Adresse e-mail')}</dt>
            <dd>{profile.email}</dd>
            <dt>{t('Double authentification')}</dt>
            <dd>{profile.mfaEnabled ? t('Activée') : t('Non activée')}</dd>
          </dl>
        </section>
      )}

      {profile && user?.role === 'patient' && <PatientMfa enabled={profile.mfaEnabled} onChange={reload} />}

      <section className="card" aria-labelledby="password-title">
        <h2 id="password-title">{t('Changer mon mot de passe')}</h2>
        {error && <Message kind="error">{error}</Message>}
        {notice && <Message kind="success">{notice}</Message>}
        <form onSubmit={handleSubmit}>
          <TextField
            label="Mot de passe actuel"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
          <TextField
            label="Nouveau mot de passe"
            type="password"
            autoComplete="new-password"
            hint={t('{n} caractères minimum, avec majuscule, minuscule, chiffre et symbole', { n: MIN_PASSWORD_LENGTH })}
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
          <TextField
            label="Confirmer le nouveau mot de passe"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <button type="submit">{t('Modifier le mot de passe')}</button>
        </form>
      </section>
    </>
  )
}
