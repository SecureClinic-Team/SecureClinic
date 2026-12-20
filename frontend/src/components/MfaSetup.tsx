import { useState, type FormEvent } from 'react'
import { enableMfa, startMfaSetup, type MfaSetup as Setup } from '../api/auth.ts'
import { useLang } from '../i18n/useLang.ts'
import Message from './Message.tsx'
import QrCode from './QrCode.tsx'
import TextField from './TextField.tsx'

// Un lien otpauth:// ouvre l'application d'authentification du téléphone.
// On vérifie le début de l'adresse avant de l'afficher comme lien.
const isOtpAuth = (url: string) => url.startsWith('otpauth://')

// Activation du MFA : 1) afficher la clé, 2) saisir le code à 6 chiffres.
// Utilisé à la première connexion du personnel (le serveur l'exige).
export default function MfaSetup({ onDone }: { onDone: () => void }) {
  const { t } = useLang()
  const [setup, setSetup] = useState<Setup | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleStart() {
    setBusy(true)
    setError('')
    try {
      setSetup(await startMfaSetup())
    } catch {
      setError('Activation impossible. Reconnectez-vous puis réessayez.')
    } finally {
      setBusy(false)
    }
  }

  async function handleEnable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code'))
    setBusy(true)
    setError('')
    try {
      await enableMfa(code)
      onDone()
    } catch {
      setError('Code incorrect. Vérifiez le code affiché par votre application.')
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="mfa-title">
      <h2 id="mfa-title">{t("Activer l'authentification à deux facteurs")}</h2>
      <p>{t('Votre rôle exige un second facteur. Cette étape se fait une seule fois.')}</p>
      <p className="hint">{t("Il vous faut une application d'authentification sur votre téléphone, par exemple Google Authenticator ou Microsoft Authenticator.")}</p>

      {!setup ? (
        <button type="button" onClick={handleStart} disabled={busy}>
          {t('Afficher ma clé secrète')}
        </button>
      ) : (
        <form onSubmit={handleEnable}>
          <p>{t("Dans votre application d'authentification, ajoutez un compte avec cette clé :")}</p>
          <p>
            <code aria-label={t('Clé secrète')}>{setup.secret.match(/.{1,4}/g)?.join(' ')}</code>
          </p>
          <p className="hint">{t("Dans l'application, choisissez « Saisir une clé de configuration ». Elle affiche ensuite un code à 6 chiffres qui change toutes les 30 secondes : tapez-le ci-dessous.")}</p>
          {isOtpAuth(setup.qrCodeUrl) && (
            <>
              {/* Sur ordinateur : un QR code à scanner. Sur téléphone : le lien (voir index.css). */}
              <div className="qr-box">
                <p className="hint">{t("Ou scannez ce QR code avec l'application de votre téléphone :")}</p>
                <QrCode text={setup.qrCodeUrl} label={t("QR code de configuration de l'authentification")} />
              </div>
              <p className="open-link">
                <a href={setup.qrCodeUrl}>{t('Ouvrir dans mon application (téléphone)')}</a>
              </p>
            </>
          )}
          <TextField
            label="Code à 6 chiffres"
            type="text"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
          />
          <button type="submit" disabled={busy}>
            {t('Activer')}
          </button>
        </form>
      )}
      {error && <Message kind="error">{error}</Message>}
    </section>
  )
}
