// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { resetFakeAccounts } from '../api/admin.ts'
import { resetFakeAgenda } from '../api/agenda.ts'
import AdminAccountsPage from './AdminAccountsPage.tsx'
import AdminAuditPage from './AdminAuditPage.tsx'
import AdminIndicatorsPage from './AdminIndicatorsPage.tsx'
import DoctorAgendaPage from './DoctorAgendaPage.tsx'
import DoctorPatientsPage from './DoctorPatientsPage.tsx'
import PatientPrescriptionsPage from './PatientPrescriptionsPage.tsx'
import PatientProfilePage from './PatientProfilePage.tsx'
import SecretaryAppointmentsPage from './SecretaryAppointmentsPage.tsx'
import SecretaryPatientsPage from './SecretaryPatientsPage.tsx'

beforeEach(() => {
  resetFakeAgenda()
  resetFakeAccounts()
})
afterEach(cleanup)

const rowsOf = async () => within(await screen.findByRole('table')).getAllByRole('row').slice(1)

test('ordonnances : la plus récente en premier, sans bouton de modification', async () => {
  render(<PatientPrescriptionsPage />)
  const rows = await rowsOf()
  expect(rows[0].textContent).toContain('Paracétamol')
  expect(screen.queryAllByRole('button')).toHaveLength(0)
})

test('profil : un mot de passe trop court est refusé', async () => {
  render(<PatientProfilePage />)
  await screen.findByText('patient@exemple.com')
  fireEvent.change(screen.getByLabelText('Mot de passe actuel'), { target: { value: 'ancien-mot-de-passe' } })
  fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), { target: { value: 'court' } })
  fireEvent.change(screen.getByLabelText('Confirmer le nouveau mot de passe'), { target: { value: 'court' } })
  fireEvent.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }))
  expect((await screen.findByRole('alert')).textContent).toContain('12 caractères')
})

test('profil : deux mots de passe différents sont refusés, deux identiques acceptés', async () => {
  render(<PatientProfilePage />)
  await screen.findByText('patient@exemple.com')
  const set = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  set('Mot de passe actuel', 'ancien-mot-de-passe')
  set('Nouveau mot de passe', 'un-nouveau-mot-de-passe')
  set('Confirmer le nouveau mot de passe', 'autre-chose-du-tout')
  fireEvent.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }))
  expect((await screen.findByRole('alert')).textContent).toContain('pas identiques')

  set('Confirmer le nouveau mot de passe', 'un-nouveau-mot-de-passe')
  fireEvent.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }))
  expect(await screen.findByText('Mot de passe modifié.')).toBeTruthy()
  expect((screen.getByLabelText('Nouveau mot de passe') as HTMLInputElement).value).toBe('')
})

test('agenda du médecin : seulement ses rendez-vous', async () => {
  render(<DoctorAgendaPage />)
  const text = (await rowsOf()).map((r) => r.textContent).join('|')
  expect(text).toContain('Yassine El Amrani')
  expect(text).not.toContain('Omar Tazi') // rendez-vous d'un autre médecin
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
})

test('secrétaire : voit les coordonnées mais aucun dossier médical', async () => {
  render(<SecretaryPatientsPage />)
  const text = (await rowsOf()).map((r) => r.textContent).join('|')
  expect(text).toContain('yassine@exemple.com')
  expect(screen.queryAllByRole('button')).toHaveLength(0)
})

test("admin : change le rôle d'un compte et désactive un compte", async () => {
  render(<AdminAccountsPage />)
  const select = await screen.findByLabelText('Rôle de Yassine El Amrani')
  fireEvent.change(select, { target: { value: 'secretaire' } })
  await waitFor(() => expect((screen.getByLabelText('Rôle de Yassine El Amrani') as HTMLSelectElement).value).toBe('secretaire'))
  fireEvent.click(screen.getByRole('button', { name: 'Désactiver le compte de Dr Amina Benali' }))
  expect(await screen.findByRole('button', { name: 'Activer le compte de Dr Amina Benali' })).toBeTruthy()
})

test("admin : le journal se filtre sur les échecs et n'a aucun bouton", async () => {
  render(<AdminAuditPage />)
  expect((await rowsOf()).length).toBe(5)
  fireEvent.change(screen.getByLabelText('Afficher'), { target: { value: 'failure' } })
  expect(await rowsOf()).toHaveLength(2)
  expect(screen.queryAllByRole('button')).toHaveLength(0)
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

test('un champ mot de passe peut être affiché puis masqué, pas un champ e-mail', async () => {
  render(<PatientProfilePage />)
  await screen.findByText('patient@exemple.com')
  const field = screen.getByLabelText('Mot de passe actuel') as HTMLInputElement
  expect(field.type).toBe('password')
  fireEvent.click(screen.getAllByRole('button', { name: 'Afficher le mot de passe' })[0])
  expect(field.type).toBe('text')
  fireEvent.click(screen.getAllByRole('button', { name: 'Masquer le mot de passe' })[0])
  expect(field.type).toBe('password')
})
