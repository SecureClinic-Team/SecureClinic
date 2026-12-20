// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from '../App.tsx'
import { setToken } from '../api/client.ts'
import AuthProvider from '../auth/AuthProvider.tsx'

// Un faux serveur : il répond comme l'API de Noura.
let calls: { url: string; options: RequestInit }[] = []
let secretaryHasMfa = false

const session = (name: string, role: string) => ({
  token: 'jeton-secret',
  token_type: 'Bearer',
  user: { id: 1, name, email: 'x@exemple.com', role, mfa_enabled: false },
})

function stubServer() {
  calls = []
  secretaryHasMfa = false
  vi.stubGlobal('fetch', async (url: string, options: RequestInit = {}) => {
    calls.push({ url, options })
    const sent = options.body ? JSON.parse(String(options.body)) : {}
    if (url === '/api/login') {
      if (sent.email === 'patient@exemple.com' && sent.password === 'bon')
        return Response.json(session('Yassine El Amrani', 'patient'))
      if (sent.email === 'medecin@exemple.com' && sent.password === 'bon') {
        if (!sent.mfa_code) return Response.json({ message: 'Code requis.', requires_mfa_code: true }, { status: 403 })
        if (sent.mfa_code === '123456') return Response.json(session('Dr Amina Benali', 'doctor'))
        return Response.json({ message: 'Code invalide.' }, { status: 401 })
      }
      if (sent.email === 'secretaire@exemple.com' && sent.password === 'bon') {
        if (secretaryHasMfa && sent.mfa_code === '654321') return Response.json(session('Nadia Fassi', 'secretary'))
        if (secretaryHasMfa) return Response.json({ message: 'Code requis.', requires_mfa_code: true }, { status: 403 })
        return Response.json(
          { message: 'MFA à activer.', requires_mfa_setup: true, setup_token: 'jeton-limite', token_type: 'Bearer' },
          { status: 403 },
        )
      }
      return Response.json({ message: 'Identifiants invalides.' }, { status: 401 })
    }
    if (url === '/api/register') {
      if (sent.email === 'pris@exemple.com')
        return Response.json({ message: 'Email déjà utilisé.', errors: { email: ['pris'] } }, { status: 422 })
      return Response.json(session(sent.name, 'patient'), { status: 201 })
    }
    if (url === '/api/mfa/setup')
      return Response.json({ secret: 'JBSWY3DPEHPK3PXP', qr_code_url: 'otpauth://totp/SecureClinic:nadia?secret=JBSWY3DPEHPK3PXP' })
    if (url === '/api/mfa/enable') {
      if (sent.code !== '654321') return Response.json({ message: 'Code invalide.' }, { status: 400 })
      secretaryHasMfa = true
      return Response.json({ message: 'MFA activé.', mfa_enabled: true, relogin_required: true })
    }
    if (url === '/api/logout') return Response.json({ message: 'ok' })
    return Response.json({ data: [] }) // les écrans qui s'ouvrent ensuite
  })
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

function fillLogin(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
}

beforeEach(stubServer)
afterEach(() => {
  cleanup()
  setToken(null)
  vi.unstubAllGlobals()
})

test("un patient se connecte et arrive sur « Mes rendez-vous »", async () => {
  renderAt('/connexion')
  fillLogin('patient@exemple.com', 'bon')
  expect(await screen.findByRole('heading', { name: 'Mes rendez-vous' })).toBeTruthy()
})

test("le rôle « doctor » de l'API ouvre l'agenda du médecin", async () => {
  renderAt('/connexion')
  fillLogin('medecin@exemple.com', 'bon')
  const code = await screen.findByLabelText('Code à 6 chiffres')
  fireEvent.change(code, { target: { value: '123456' } })
  fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
  expect(await screen.findByRole('heading', { name: 'Mon agenda' })).toBeTruthy()
})

test('un code MFA faux ne connecte pas', async () => {
  renderAt('/connexion')
  fillLogin('medecin@exemple.com', 'bon')
  fireEvent.change(await screen.findByLabelText('Code à 6 chiffres'), { target: { value: '000000' } })
  fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Connexion impossible')
  expect(screen.queryByRole('heading', { name: 'Mon agenda' })).toBeNull()
})

test("un compte du personnel sans MFA active son MFA avec le jeton limité, puis se reconnecte avec son code", async () => {
  renderAt('/connexion')
  fillLogin('secretaire@exemple.com', 'bon')
  fireEvent.click(await screen.findByRole('button', { name: 'Afficher ma clé secrète' }))
  expect((await screen.findByLabelText('Clé secrète')).textContent).toBe('JBSW Y3DP EHPK 3PXP')

  // Le jeton limité est utilisé pour l'activation (jamais le mot de passe seul)
  const setupCall = calls.find((c) => c.url === '/api/mfa/setup')!
  expect((setupCall.options.headers as Record<string, string>).Authorization).toBe('Bearer jeton-limite')

  // Un mauvais code n'active rien
  const codeField = () => screen.getAllByLabelText('Code à 6 chiffres').at(-1)!
  fireEvent.change(codeField(), { target: { value: '000000' } })
  fireEvent.click(screen.getByRole('button', { name: 'Activer' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Code incorrect')

  // Le bon code active le MFA, puis on revient à la connexion avec le champ du code
  fireEvent.change(codeField(), { target: { value: '654321' } })
  fireEvent.click(screen.getByRole('button', { name: 'Activer' }))
  expect((await screen.findByRole('status')).textContent).toContain('est activée')
  fireEvent.change(codeField(), { target: { value: '654321' } })
  fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
  expect(await screen.findByRole('heading', { name: 'Rendez-vous' })).toBeTruthy()
})

test("le lien « otpauth » n'est montré que s'il commence bien par otpauth://", async () => {
  renderAt('/connexion')
  fillLogin('secretaire@exemple.com', 'bon')
  fireEvent.click(await screen.findByRole('button', { name: 'Afficher ma clé secrète' }))
  const link = await screen.findByRole('link', { name: /Ouvrir dans mon application/ })
  expect(link.getAttribute('href')?.startsWith('otpauth://')).toBe(true)
})

test("l'écran d'activation dessine un QR code de la clé, sans l'envoyer ailleurs", async () => {
  renderAt('/connexion')
  fillLogin('secretaire@exemple.com', 'bon')
  fireEvent.click(await screen.findByRole('button', { name: 'Afficher ma clé secrète' }))
  const qr = await screen.findByRole('img', { name: /QR code/ })
  expect(qr.querySelector('path')?.getAttribute('d')?.length).toBeGreaterThan(100)
  // Aucun appel réseau en plus de la connexion et de /mfa/setup
  expect(calls.map((c) => c.url).filter((u) => !u.startsWith('/api/'))).toEqual([])
})

test("mauvais identifiants : un message unique, qui ne dit pas quel champ est faux", async () => {
  renderAt('/connexion')
  fillLogin('inconnu@exemple.com', 'mauvais')
  const message = (await screen.findByRole('alert')).textContent
  expect(message).toBe('Connexion impossible. Vérifiez vos informations puis réessayez.')
})

test("après la connexion, les appels suivants portent le jeton (jamais stocké dans le navigateur)", async () => {
  renderAt('/connexion')
  fillLogin('patient@exemple.com', 'bon')
  await screen.findByRole('heading', { name: 'Mes rendez-vous' })
  await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/appointments'))).toBe(true))
  const next = calls.find((c) => c.url.startsWith('/api/appointments'))!
  expect((next.options.headers as Record<string, string>).Authorization).toBe('Bearer jeton-secret')
  expect(JSON.stringify({ ...localStorage })).not.toContain('jeton-secret')
  expect(JSON.stringify({ ...sessionStorage })).not.toContain('jeton-secret')
})

test('se déconnecter appelle /logout puis oublie le jeton', async () => {
  renderAt('/connexion')
  fillLogin('patient@exemple.com', 'bon')
  await screen.findByRole('heading', { name: 'Mes rendez-vous' })
  fireEvent.click(screen.getAllByRole('button', { name: 'Se déconnecter' })[0])
  expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeTruthy()
  const logout = calls.find((c) => c.url === '/api/logout')!
  expect((logout.options.headers as Record<string, string>).Authorization).toBe('Bearer jeton-secret')
  fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: 'patient@exemple.com' } })
  calls.length = 0
  fillLogin('inconnu@exemple.com', 'x')
  await screen.findByRole('alert')
  expect((calls[0].options.headers as Record<string, string>).Authorization).toBeUndefined()
})

function fillRegister(email: string) {
  fireEvent.change(screen.getByLabelText('Nom complet'), { target: { value: 'Salma Berrada' } })
  fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'Mot-De-Passe-2026!' } })
  fireEvent.change(screen.getByLabelText('Confirmer le mot de passe'), { target: { value: 'Mot-De-Passe-2026!' } })
  fireEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))
}

test("l'inscription envoie seulement nom, e-mail et mots de passe (jamais de rôle) puis ouvre l'espace patient", async () => {
  renderAt('/inscription')
  fillRegister('nouvelle@exemple.com')
  expect(await screen.findByRole('heading', { name: 'Mes rendez-vous' })).toBeTruthy()
  const sent = JSON.parse(String(calls.find((c) => c.url === '/api/register')!.options.body))
  expect(Object.keys(sent).sort()).toEqual(['email', 'name', 'password', 'password_confirmation'])
})

test("une adresse déjà prise donne un message qui ne révèle pas qu'elle existe", async () => {
  renderAt('/inscription')
  fillRegister('pris@exemple.com')
  const message = (await screen.findByRole('alert')).textContent ?? ''
  expect(message).toContain('Inscription impossible')
  expect(message).not.toContain('déjà utilisé')
})
