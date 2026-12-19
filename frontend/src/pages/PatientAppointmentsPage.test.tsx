// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import PatientAppointmentsPage from './PatientAppointmentsPage.tsx'

// Un faux serveur : il répond comme l'API de Bachir, avec des données en mémoire.
const HOUR = 60 * 60 * 1000
const doctors = [
  { id: 1, name: 'Dr Amina Benali', specialty: 'Médecine générale' },
  { id: 2, name: 'Dr Karim Idrissi', specialty: 'Cardiologie' },
  { id: 3, name: 'Dr Salma Haddad', specialty: 'Dermatologie' },
]

type FakeAppointment = { id: number; doctor: string; specialty: string; starts_at: string; status: string }

function startingAppointments(): FakeAppointment[] {
  const at = (offset: number) => new Date(Date.now() + offset).toISOString()
  const row = (id: number, d: number, offset: number, status = 'planned') => ({
    id, doctor: doctors[d].name, specialty: doctors[d].specialty, starts_at: at(offset), status,
  })
  return [row(1, 0, 3 * 24 * HOUR), row(2, 1, 5 * HOUR), row(3, 1, -10 * 24 * HOUR), row(4, 2, 7 * 24 * HOUR, 'cancelled')]
}

function stubServer() {
  let appointments = startingAppointments()
  vi.stubGlobal('fetch', async (url: string, options: RequestInit = {}) => {
    const method = options.method ?? 'GET'
    const path = url.split('?')[0]
    if (path.endsWith('/slots')) {
      const slots: string[] = []
      for (let day = 2; day <= 6; day++) {
        for (const [hour, minute] of [[9, 0], [14, 30]]) {
          const date = new Date()
          date.setDate(date.getDate() + day)
          date.setHours(hour, minute, 0, 0)
          slots.push(date.toISOString())
        }
      }
      return Response.json({ data: slots })
    }
    if (path === '/api/doctors') return Response.json({ data: doctors })
    if (path === '/api/appointments' && method === 'POST') {
      const body = JSON.parse(options.body as string)
      const doctor = doctors.find((d) => d.id === body.doctor_id)!
      appointments = [...appointments, { id: 99, doctor: doctor.name, specialty: doctor.specialty, starts_at: body.starts_at, status: 'planned' }]
      return Response.json({ data: {} }, { status: 201 })
    }
    if (path === '/api/appointments') return Response.json({ data: appointments })
    if (method === 'DELETE') {
      const id = Number(path.split('/').pop())
      appointments = appointments.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a))
      return Response.json({ data: {} })
    }
    return new Response('', { status: 404 })
  })
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

beforeEach(() => {
  stubServer()
  render(<PatientAppointmentsPage />)
})

// Les lignes du tableau, sans la ligne d'en-tête
async function tableRows() {
  const table = await screen.findByRole('table')
  return within(table).getAllByRole('row').slice(1)
}

test('la liste affiche les rendez-vous avec leur statut', async () => {
  const rows = await tableRows()
  expect(rows).toHaveLength(4)
  const text = rows.map((row) => row.textContent).join(' | ')
  expect(text).toContain('À venir')
  expect(text).toContain('Passé')
  expect(text).toContain('Annulé')
})

test("l'annulation est bloquée à moins de 24 h, permise sinon", async () => {
  const rows = await tableRows()
  const buttons = screen.getAllByRole('button', { name: /^Annuler le rendez-vous/ })
  // 2 rendez-vous à venir : un dans 3 jours (permis) et un dans 5 h (bloqué)
  expect(buttons).toHaveLength(2)
  expect(buttons.filter((button) => (button as HTMLButtonElement).disabled)).toHaveLength(1)
  expect(rows.length).toBe(4)
})

test('annuler un rendez-vous le passe au statut Annulé', async () => {
  await tableRows()
  const allowed = screen
    .getAllByRole('button', { name: /^Annuler le rendez-vous/ })
    .find((button) => !(button as HTMLButtonElement).disabled)!
  fireEvent.click(allowed)
  expect((await screen.findByRole('status')).textContent).toBe('Rendez-vous annulé.')
  const rows = await tableRows()
  expect(rows.filter((row) => row.textContent?.includes('Annulé'))).toHaveLength(2)
})

test('réserver un créneau ajoute un rendez-vous', async () => {
  await tableRows()
  fireEvent.change(screen.getByLabelText('Médecin'), { target: { value: '1' } })
  // les créneaux arrivent après le choix du médecin : on choisit un jour, puis une heure
  const day = (await screen.findAllByRole('button', { pressed: false })).find(
    (button) => button.classList.contains('cal-day') && !(button as HTMLButtonElement).disabled,
  )!
  fireEvent.click(day)
  fireEvent.click((await screen.findAllByRole('radio'))[0])
  fireEvent.click(screen.getByRole('button', { name: 'Réserver' }))
  expect((await screen.findByText('Rendez-vous réservé.')).textContent).toBe('Rendez-vous réservé.')
  expect(await tableRows()).toHaveLength(5)
})

test('un rendez-vous annulé est grisé, pas les autres', async () => {
  const rows = await tableRows()
  const muted = rows.filter((row) => row.classList.contains('muted-row'))
  expect(muted).toHaveLength(1)
  expect(muted[0].textContent).toContain('Annulé')
})

test('la carte « Prochain rendez-vous » montre le rendez-vous à venir le plus proche', async () => {
  const card = await screen.findByRole('region', { name: /Prochain rendez-vous/ })
  expect(card.textContent).toContain('Dr Karim Idrissi') // celui dans 5 h, pas celui dans 3 jours
  expect(card.textContent).toMatch(/dans 5 heures/)
})

test('les tableaux défilent au clavier au lieu d\'être coupés', async () => {
  const region = await screen.findByRole('region', { name: 'Liste de mes rendez-vous' })
  expect(region.getAttribute('tabindex')).toBe('0')
})
