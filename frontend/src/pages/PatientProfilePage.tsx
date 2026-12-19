import { useState, type FormEvent } from 'react'
import { GENERIC_ERROR } from '../api/client.ts'
import { MIN_PASSWORD_LENGTH, changePassword, getProfile } from '../api/profile.ts'
import Message from '../components/Message.tsx'
import TextField from '../components/TextField.tsx'
import useLoad from '../components/useLoad.ts'
import { useLang } from '../i18n/useLang.ts'

// L'écran « Mon profil » du patient : ses informations et le changement de mot de passe.
export default function PatientProfilePage() {
  const { t } = useLang()
  const { data: profile, error: loadError } = useLoad(getProfile)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    // Ces contrôles aident l'utilisateur. Le serveur doit refaire les mêmes.
    if (next.length < MIN_PASSWORD_LENGTH) {
      setError(t('Le nouveau mot de passe doit avoir au moins {n} caractères.', { n: MIN_PASSWORD_LENGTH }))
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
    } catch {
      setError(GENERIC_ERROR)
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
            <dt>{t('Téléphone')}</dt>
            <dd>{profile.phone}</dd>
            <dt>{t('Double authentification')}</dt>
            <dd>{profile.mfaEnabled ? t('Activée') : t('Non activée')}</dd>
          </dl>
        </section>
      )}

      <section className="card" aria-labelledby="password-title">
        <h2 id="password-title">{t('Changer mon mot de passe')}</h2>
        {error && <Message kind="error">{error}</Message>}
        {notice && <Message kind="empty">{notice}</Message>}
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
            hint={t('{n} caractères minimum.', { n: MIN_PASSWORD_LENGTH })}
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
