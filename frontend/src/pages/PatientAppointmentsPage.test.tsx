// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { resetFakeAppointments } from '../api/appointments.ts'
import PatientAppointmentsPage from './PatientAppointmentsPage.tsx'

beforeEach(resetFakeAppointments)
afterEach(cleanup)

beforeEach(() => {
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
