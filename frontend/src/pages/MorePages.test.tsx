// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setToken } from '../api/client.ts'
import { AuthContext, type Auth } from '../auth/useAuth.ts'
import AdminAccountsPage from './AdminAccountsPage.tsx'
import AdminAuditPage from './AdminAuditPage.tsx'
import AdminIndicatorsPage from './AdminIndicatorsPage.tsx'
import DoctorAgendaPage from './DoctorAgendaPage.tsx'
import DoctorPatientsPage from './DoctorPatientsPage.tsx'
import PatientPrescriptionsPage from './PatientPrescriptionsPage.tsx'
import ProfilePage from './ProfilePage.tsx'
import SecretaryAppointmentsPage from './SecretaryAppointmentsPage.tsx'
import SecretaryPatientsPage from './SecretaryPatientsPage.tsx'

// Le profil lit l'utilisateur connecté : on en fournit un (patient par défaut).
const renderProfile = (role: 'patient' | 'medecin' = 'patient') => {
  const auth: Auth = { user: { name: 'Test', role }, signIn: () => {}, signOut: () => {} }
  return render(
    <AuthContext.Provider value={auth}>
      <ProfilePage />
    </AuthContext.Provider>,
  )
}

// Un faux serveur : il répond comme l'API de Bachir, avec des données en mémoire.
const HOUR = 60 * 60 * 1000
const at = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString()

const patients = [
  { id: 1, name: 'Yassine El Amrani', email: 'yassine@exemple.com', phone: '06 11 11 11 11', last_visit: '2026-12-02T10:00:00Z' },
  { id: 2, name: 'Salma Berrada', email: 'salma@exemple.com', phone: null, last_visit: null },
  { id: 3, name: 'Omar Tazi', email: 'omar@exemple.com', phone: '06 33 33 33 33', last_visit: null },
]

type Row = { id: number; patient: string; doctor: string; starts_at: string; status: string }
const staffRow = (id: number, patient: string, doctor: string, hours: number, status = 'planned'): Row =>
  ({ id, patient, doctor, starts_at: at(hours), status })

let calls: string[] = []
let createdAccount: Record<string, string> = {}
let prescriptionSent: { medication: string; pdf: File; jsonHeader: boolean } | null = null

function stubServer() {
  calls = []
  // Le médecin « Dr Amina Benali » ne voit que les siens : c'est le serveur qui filtre.
  let all = [
    staffRow(1, 'Yassine El Amrani', 'Dr Amina Benali', 3),
    staffRow(2, 'Salma Berrada', 'Dr Amina Benali', 27),
    staffRow(3, 'Omar Tazi', 'Dr Karim Idrissi', 50),
    staffRow(4, 'Yassine El Amrani', 'Dr Amina Benali', -72),
    staffRow(5, 'Salma Berrada', 'Dr Salma Haddad', 96, 'cancelled'),
  ]
  // Faux serveur des comptes : un compte verrouillé, le reste actif.
  let users = [
    { id: 1, name: 'Yassine El Amrani', email: 'yassine@exemple.com', role: 'patient', mfa_enabled: false, locked_until: null as string | null },
    { id: 2, name: 'Dr Amina Benali', email: 'amina@exemple.com', role: 'doctor', mfa_enabled: true, locked_until: null },
    { id: 4, name: 'Omar Tazi', email: 'omar@exemple.com', role: 'patient', mfa_enabled: false, locked_until: new Date(Date.now() + 600000).toISOString() },
  ]
  const records: Record<number, { id: number; title: string; details: string | null; created_at: string }[]> = { 1: [], 2: [], 3: [] }
  vi.stubGlobal('fetch', async (url: string, options: RequestInit = {}) => {
    const method = options.method ?? 'GET'
    const path = url.split('?')[0]
    calls.push(`${method} ${path}`)
    if (path === '/api/agenda') return Response.json({ data: all.filter((a) => a.doctor === 'Dr Amina Benali') })
    if (path === '/api/staff/appointments' && method === 'GET') return Response.json({ data: all })
    if (path.startsWith('/api/staff/appointments/') && method === 'DELETE') {
      const id = Number(path.split('/').pop())
      all = all.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a))
      return Response.json({ data: {} })
    }
    if (path === '/api/medical-access-logs')
      return Response.json({
        data: [
          { id: 3, actor_id: 2, resource_type: 'patient_record', action: 'create_patient_record', outcome: 'allowed', created_at: new Date().toISOString() },
          { id: 2, actor_id: 9, resource_type: 'patient_record', action: 'list_patient_records', outcome: 'denied', created_at: new Date().toISOString() },
          { id: 1, actor_id: 1, resource_type: 'prescription', action: 'download_pdf', outcome: 'allowed', created_at: new Date().toISOString() },
        ],
      })
    if (path === '/api/admin/users' && method === 'POST') {
      createdAccount = JSON.parse(options.body as string)
      users = [...users, { id: 9, name: createdAccount.name, email: createdAccount.email, role: createdAccount.role, mfa_enabled: false, locked_until: null }]
      return Response.json({ message: 'ok' }, { status: 201 })
    }
    if (path === '/api/admin/users') return Response.json({ data: users })
    if (path.endsWith('/reset-password')) return Response.json({ temporary_password: 'Tmp-Pass-1234' })
    const adminUser = path.match(/^\/api\/admin\/users\/(\d+)(\/unlock|\/force-mfa)?$/)
    if (adminUser) {
      const id = Number(adminUser[1])
      if (adminUser[2] === '/unlock') users = users.map((u) => (u.id === id ? { ...u, locked_until: null } : u))
      else if (adminUser[2]) users = users.map((u) => (u.id === id ? { ...u, mfa_enabled: false } : u))
      else if (method === 'DELETE') users = users.filter((u) => u.id !== id)
      else if (method === 'PATCH') users = users.map((u) => (u.id === id ? { ...u, ...JSON.parse(options.body as string) } : u))
      return Response.json({ message: 'ok' })
    }
    if (path === '/api/admin/indicators')
      return Response.json({ data: { failed_logins_24h: 12, locked_accounts: 1, mfa_coverage: 64, audit_events_24h: 238 } })
    if (path === '/api/user') return Response.json({ id: 1, name: 'Yassine El Amrani', email: 'patient@exemple.com', role: 'patient', mfa_enabled: false })
    if (path === '/api/user/change-password') {
      const body = JSON.parse(options.body as string)
      // Le serveur refuse l'ancien mot de passe s'il est faux.
      if (body.current_password !== 'Ancien-Mot-2026!') return Response.json({ message: 'refusé' }, { status: 422 })
      return Response.json({ message: 'ok' })
    }
    if (path === '/api/patients/1/prescriptions' && method === 'GET')
      return Response.json({ data: [{ id: 7, doctor: 'Dr Amina Benali', issued_at: '2026-11-20T09:40:00Z', medication: 'Amoxicilline 500 mg', instructions: '2 fois par jour.' }] })
    if (path === '/api/prescriptions/7/pdf') return new Response(new Blob(['%PDF-1.4'], { type: 'application/pdf' }), { headers: { 'Content-Type': 'application/pdf' } })
    if (path === '/api/patients/1/prescriptions' && method === 'POST') {
      const form = options.body as FormData
      // Un envoi de fichier ne doit pas être forcé en JSON : le navigateur fixe le type lui-même.
      prescriptionSent = {
        medication: String(form.get('medication')),
        pdf: form.get('pdf') as File,
        jsonHeader: (options.headers as Record<string, string>)['Content-Type'] === 'application/json',
      }
      return Response.json({ data: {} }, { status: 201 })
    }
    if (path === '/api/patients') return Response.json({ data: patients })
    const recordsPath = path.match(/^\/api\/patients\/(\d+)\/records$/)
    if (recordsPath) {
      const id = Number(recordsPath[1])
      if (method === 'POST') {
        const body = JSON.parse(options.body as string)
        records[id] = [...records[id], { id: 100, title: body.title, details: body.details, created_at: new Date().toISOString() }]
        return Response.json({ data: {} }, { status: 201 })
      }
      return Response.json({ data: records[id] })
    }
    return new Response('', { status: 404 })
  })
}

beforeEach(() => {
  stubServer()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const rowsOf = async () => within(await screen.findByRole('table')).getAllByRole('row').slice(1)

test('ordonnances : la plus récente en premier, sans bouton de modification', async () => {
  // Faux serveur : GET /api/prescriptions de Bachir, plus ancienne en premier.
  vi.stubGlobal('fetch', async () =>
    Response.json({
      data: [
        { id: 1, doctor: 'Dr Karim Idrissi', issued_at: '2026-09-14T08:30:00Z', medication: 'Vitamine D 100 000 UI', instructions: '1 ampoule tous les 3 mois.' },
        { id: 2, doctor: 'Dr Amina Benali', issued_at: '2026-11-20T09:40:00Z', medication: 'Paracétamol 1 g', instructions: '1 comprimé jusqu’à 3 fois par jour.' },
      ],
    }),
  )
  render(<PatientPrescriptionsPage />)
  const rows = await rowsOf()
  expect(rows[0].textContent).toContain('Paracétamol')
  // seul bouton de la ligne : le téléchargement
  const buttons = screen.getAllByRole('button')
  expect(buttons.map((b) => b.textContent)).toEqual(['Télécharger', 'Télécharger'])
})

test('ordonnances : le téléchargement envoie le jeton et enregistre le PDF', async () => {
  const fetchMock = vi.fn(async (url: string) =>
    url.endsWith('/pdf')
      ? new Response('%PDF-1.4', { headers: { 'Content-Type': 'application/pdf' } })
      : Response.json({ data: [{ id: 2, doctor: 'Dr Amina Benali', issued_at: '2026-11-20T09:40:00Z', medication: 'Paracétamol 1 g', instructions: '3 fois par jour.' }] }),
  )
  vi.stubGlobal('fetch', fetchMock)
  setToken('abc123')
  URL.createObjectURL = vi.fn(() => 'blob:fake')
  URL.revokeObjectURL = vi.fn()
  render(<PatientPrescriptionsPage />)
  fireEvent.click(await screen.findByRole('button', { name: /^Télécharger l'ordonnance/ }))
  await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalled())
  const [, options] = fetchMock.mock.calls[1] as unknown as [string, RequestInit]
  expect((options.headers as Record<string, string>).Authorization).toBe('Bearer abc123')
  setToken(null)
})

test("ordonnances : un fichier qui n'est pas un PDF donne le message générique", async () => {
  vi.stubGlobal('fetch', async (url: string) =>
    url.endsWith('/pdf')
      ? new Response('<html>pas un pdf</html>', { headers: { 'Content-Type': 'text/html' } })
      : Response.json({ data: [{ id: 2, doctor: 'Dr Amina Benali', issued_at: '2026-11-20T09:40:00Z', medication: 'Paracétamol 1 g', instructions: '3 fois par jour.' }] }),
  )
  render(<PatientPrescriptionsPage />)
  fireEvent.click(await screen.findByRole('button', { name: /^Télécharger l'ordonnance/ }))
  expect((await screen.findByRole('alert')).textContent).toBe('Une erreur est survenue. Réessayez plus tard.')
})

test('profil : un mot de passe trop court est refusé', async () => {
  renderProfile()
  await screen.findByText('patient@exemple.com')
  fireEvent.change(screen.getByLabelText('Mot de passe actuel'), { target: { value: 'Ancien-Mot-2026!' } })
  fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), { target: { value: 'court' } })
  fireEvent.change(screen.getByLabelText('Confirmer le nouveau mot de passe'), { target: { value: 'court' } })
  fireEvent.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }))
  expect((await screen.findByRole('alert')).textContent).toContain('12 caractères minimum')
})

test('profil : deux mots de passe différents sont refusés, deux identiques acceptés', async () => {
  renderProfile()
  await screen.findByText('patient@exemple.com')
  const set = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  set('Mot de passe actuel', 'Ancien-Mot-2026!')
  set('Nouveau mot de passe', 'Nouveau-Mot-2027#')
  set('Confirmer le nouveau mot de passe', 'Autre-Chose-2028#')
  fireEvent.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }))
  expect((await screen.findByRole('alert')).textContent).toContain('pas identiques')

  set('Confirmer le nouveau mot de passe', 'Nouveau-Mot-2027#')
  fireEvent.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }))
  expect(await screen.findByText('Mot de passe modifié.')).toBeTruthy()
  expect((screen.getByLabelText('Nouveau mot de passe') as HTMLInputElement).value).toBe('')
})

test("agenda du médecin : appelle /agenda et n'affiche que ses rendez-vous", async () => {
  render(<DoctorAgendaPage />)
  const text = (await rowsOf()).map((r) => r.textContent).join('|')
  expect(text).toContain('Yassine El Amrani')
  expect(text).not.toContain('Omar Tazi') // rendez-vous d'un autre médecin
  expect(calls).toEqual(['GET /api/agenda']) // jamais la liste de la secrétaire
})

test('médecin : ouvrir un dossier et y ajouter une entrée', async () => {
  render(<DoctorPatientsPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Ouvrir le dossier de Omar Tazi' }))
  expect(await screen.findByText('Votre dossier ne contient encore aucune entrée.')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Titre'), { target: { value: 'Première visite' } })
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter au dossier' }))
  expect(await screen.findByText('Première visite')).toBeTruthy()
})

test('médecin : les champs du dossier respectent les limites du serveur', async () => {
  render(<DoctorPatientsPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Ouvrir le dossier de Omar Tazi' }))
  const title = await screen.findByLabelText('Titre')
  expect(title.getAttribute('maxlength')).toBe('150')
  expect(screen.getByLabelText('Détails').getAttribute('maxlength')).toBe('2000')
})

test("secrétaire : annule un rendez-vous à venir", async () => {
  render(<SecretaryAppointmentsPage />)
  const button = await screen.findAllByRole('button', { name: /Annuler le rendez-vous de Yassine/ })
  fireEvent.click(button[0])
  await waitFor(() => expect(screen.getAllByText('Annulé').length).toBeGreaterThan(1))
  expect(calls.some((c) => c.startsWith('DELETE /api/staff/appointments/'))).toBe(true)
})

test('secrétaire : voit les coordonnées mais aucun dossier médical', async () => {
  render(<SecretaryPatientsPage />)
  const text = (await rowsOf()).map((r) => r.textContent).join('|')
  expect(text).toContain('yassine@exemple.com')
  expect(screen.queryAllByRole('button')).toHaveLength(0)
})

test("admin : change le rôle (nom de l'API) et débloque un compte verrouillé", async () => {
  render(<AdminAccountsPage />)
  const select = await screen.findByLabelText('Rôle de Yassine El Amrani')
  // Le médecin de l'API (doctor) s'affiche comme « Médecin »
  expect((screen.getByLabelText('Rôle de Dr Amina Benali') as HTMLSelectElement).value).toBe('medecin')
  fireEvent.change(select, { target: { value: 'secretaire' } })
  await waitFor(() => expect((screen.getByLabelText('Rôle de Yassine El Amrani') as HTMLSelectElement).value).toBe('secretaire'))
  expect(calls).toContain('PATCH /api/admin/users/1')
  // Le serveur reçoit « secretary », pas « secretaire »
  fireEvent.click(await screen.findByRole('button', { name: 'Débloquer le compte de Omar Tazi' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Débloquer le compte de Omar Tazi' })).toBeNull())
  expect(calls).toContain('POST /api/admin/users/4/unlock')
})

test("admin : réinitialise le MFA du personnel (pas des patients) après confirmation", async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(<AdminAccountsPage />)
  await screen.findByRole('table')
  // Un patient n'a pas ce bouton : le MFA n'est obligatoire que pour le personnel.
  expect(screen.queryByRole('button', { name: 'Réinitialiser le MFA de Yassine El Amrani' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser le MFA de Dr Amina Benali' }))
  await waitFor(() => expect(calls).toContain('POST /api/admin/users/2/force-mfa'))
  expect(confirm).toHaveBeenCalledTimes(1)
  confirm.mockRestore()
})

test("admin : crée un compte (rôle de l'API), refuse un mot de passe faible, et supprime après confirmation", async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(<AdminAccountsPage />)
  await screen.findByRole('table')
  const form = screen.getByRole('heading', { name: 'Créer un compte' }).closest('section')!
  const inForm = within(form)
  fireEvent.change(inForm.getByLabelText('Nom'), { target: { value: 'Dr Sara Alaoui' } })
  fireEvent.change(inForm.getByLabelText('Adresse e-mail'), { target: { value: 'sara@exemple.com' } })
  fireEvent.change(inForm.getByLabelText('Mot de passe'), { target: { value: 'faible' } })
  fireEvent.submit(form.querySelector('form')!)
  expect((await inForm.findByRole('alert')).textContent).toContain('Mot de passe trop faible')
  expect(calls).not.toContain('POST /api/admin/users')

  fireEvent.change(inForm.getByLabelText('Mot de passe'), { target: { value: 'Un-Mot-De-Passe-2026!' } })
  fireEvent.submit(form.querySelector('form')!)
  await waitFor(() => expect(calls).toContain('POST /api/admin/users'))
  // Le serveur reçoit « doctor », pas « medecin »
  expect(createdAccount.role).toBe('doctor')
  expect(createdAccount.password_confirmation).toBe('Un-Mot-De-Passe-2026!')
  expect(await screen.findByText('Dr Sara Alaoui')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Supprimer le compte de Dr Sara Alaoui' }))
  await waitFor(() => expect(calls).toContain('DELETE /api/admin/users/9'))
  await waitFor(() => expect(screen.queryByText('Dr Sara Alaoui')).toBeNull())
  confirm.mockRestore()
})

test("admin : sans confirmation, rien n'est envoyé au serveur", async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  render(<AdminAccountsPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Nouveau mot de passe pour Dr Amina Benali' }))
  expect(calls.some((c) => c.includes('reset-password'))).toBe(false)
  confirm.mockRestore()
})

test("admin : le mot de passe temporaire s'affiche une fois, puis disparaît à l'action suivante", async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(<AdminAccountsPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Nouveau mot de passe pour Dr Amina Benali' }))
  expect(await screen.findByText('Tmp-Pass-1234')).toBeTruthy()
  expect(calls).toContain('POST /api/admin/users/2/reset-password')
  fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser le MFA de Dr Amina Benali' }))
  await waitFor(() => expect(screen.queryByText('Tmp-Pass-1234')).toBeNull())
  confirm.mockRestore()
})

test("admin : une erreur du serveur donne le message générique", async () => {
  vi.stubGlobal('fetch', async () => Response.json({ message: 'SQLSTATE secret' }, { status: 500 }))
  render(<AdminAccountsPage />)
  expect((await screen.findByRole('alert')).textContent).not.toContain('SQLSTATE')
})

test("admin : le journal se filtre sur les échecs et n'a aucun bouton", async () => {
  render(<AdminAuditPage />)
  expect((await rowsOf()).length).toBe(3)
  fireEvent.change(screen.getByLabelText('Afficher'), { target: { value: 'failure' } })
  const failed = await rowsOf()
  expect(failed).toHaveLength(1)
  // Le journal montre le numéro d'utilisateur et une action lisible, jamais de contenu médical
  expect(failed[0].textContent).toContain('Utilisateur n° 9')
  expect(failed[0].textContent).toContain("Consultation d'un dossier")
  expect(screen.queryAllByRole('button')).toHaveLength(0)
})

test("profil : un mot de passe sans symbole est refusé, et le serveur refuse un mauvais mot de passe actuel", async () => {
  renderProfile()
  await screen.findByText('patient@exemple.com')
  const set = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
  const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }))

  set('Mot de passe actuel', 'Ancien-Mot-2026!')
  set('Nouveau mot de passe', 'NouveauMot2027')
  set('Confirmer le nouveau mot de passe', 'NouveauMot2027')
  submit()
  expect((await screen.findByRole('alert')).textContent).toContain('symbole')
  expect(calls).not.toContain('POST /api/user/change-password')

  set('Mot de passe actuel', 'faux-mot-de-passe')
  set('Nouveau mot de passe', 'Nouveau-Mot-2027#')
  set('Confirmer le nouveau mot de passe', 'Nouveau-Mot-2027#')
  submit()
  await waitFor(() => expect(calls).toContain('POST /api/user/change-password'))
  expect((await screen.findByRole('alert')).textContent).toContain('Mot de passe refusé')
})

test("médecin : envoie une ordonnance PDF, et un fichier qui n'est pas un PDF est refusé", async () => {
  prescriptionSent = null
  render(<DoctorPatientsPage />)
  fireEvent.click(await screen.findByRole('button', { name: /^Ouvrir le dossier de Yassine/ }))
  const form = (await screen.findByRole('heading', { name: 'Ordonnances' })).closest('section')!
  const inForm = within(form)
  // Les ordonnances déjà émises sont listées, avec leur PDF
  expect(await inForm.findByText('Amoxicilline 500 mg')).toBeTruthy()
  fireEvent.change(inForm.getByLabelText('Médicament'), { target: { value: 'Paracétamol 1 g' } })
  fireEvent.change(inForm.getByLabelText('Instructions'), { target: { value: '3 fois par jour.' } })

  // Un fichier texte : refusé avant tout envoi
  const fileField = inForm.getByLabelText('Fichier PDF (5 Mo maximum)')
  fireEvent.change(fileField, { target: { files: [new File(['bonjour'], 'note.txt', { type: 'text/plain' })] } })
  // submit direct : jsdom ne voit pas les fichiers choisis dans la vérification « champ obligatoire »
  fireEvent.submit(form.querySelector('form')!)
  expect((await inForm.findByRole('alert')).textContent).toContain('PDF de 5 Mo')
  expect(prescriptionSent).toBeNull()

  // Un vrai PDF : envoyé avec le médicament, sans forcer l'en-tête JSON
  fireEvent.change(fileField, { target: { files: [new File(['%PDF-1.4'], 'ordonnance.pdf', { type: 'application/pdf' })] } })
  fireEvent.submit(form.querySelector('form')!)
  expect(await inForm.findByText('Ordonnance ajoutée.')).toBeTruthy()
  expect(prescriptionSent!.medication).toBe('Paracétamol 1 g')
  expect(prescriptionSent!.pdf.name).toBe('ordonnance.pdf')
  expect(prescriptionSent!.jsonHeader).toBe(false)
})

test('admin : les indicateurs affichent les chiffres', async () => {
  render(<AdminIndicatorsPage />)
  expect(await screen.findByText('64 %')).toBeTruthy()
  expect(screen.getByText('Comptes verrouillés')).toBeTruthy()
})

test('agenda et rendez-vous de la secrétaire : un rendez-vous annulé est grisé', async () => {
  render(<SecretaryAppointmentsPage />)
  const muted = (await rowsOf()).filter((r) => r.classList.contains('muted-row'))
  expect(muted).toHaveLength(1)
  expect(muted[0].textContent).toContain('Annulé')
  cleanup()

  // Le médecin n'a pas de rendez-vous annulé dans les données de départ : aucune ligne grisée.
  render(<DoctorAgendaPage />)
  expect((await rowsOf()).filter((r) => r.classList.contains('muted-row'))).toHaveLength(0)
})

test("profil : un patient peut activer son MFA facultatif, pas le personnel", async () => {
  const { unmount } = renderProfile()
  await screen.findByText('patient@exemple.com')
  expect(screen.getByRole('button', { name: 'Afficher ma clé secrète' })).toBeTruthy()
  unmount()
  renderProfile('medecin')
  await screen.findByText('patient@exemple.com')
  expect(screen.queryByRole('button', { name: 'Afficher ma clé secrète' })).toBeNull()
})

test('un champ mot de passe peut être affiché puis masqué, pas un champ e-mail', async () => {
  renderProfile()
  await screen.findByText('patient@exemple.com')
  const field = screen.getByLabelText('Mot de passe actuel') as HTMLInputElement
  expect(field.type).toBe('password')
  fireEvent.click(screen.getAllByRole('button', { name: 'Afficher le mot de passe' })[0])
  expect(field.type).toBe('text')
  fireEvent.click(screen.getAllByRole('button', { name: 'Masquer le mot de passe' })[0])
  expect(field.type).toBe('password')
})
