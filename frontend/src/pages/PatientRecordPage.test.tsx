// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import type { MedicalRecord } from '../api/records.ts'
import RecordList from '../components/RecordList.tsx'
import PatientRecordPage from './PatientRecordPage.tsx'

afterEach(cleanup)

test('le dossier affiche ses entrées, la plus récente en premier', async () => {
  render(<PatientRecordPage />)
  await screen.findByText('Vaccination antigrippale')
  const titles = [...document.querySelectorAll('.record-title')].map((el) => el.textContent)
  expect(titles).toEqual([
    'Vaccination antigrippale',
    'Bilan sanguin',
    'Consultation de médecine générale',
  ])
})

test('une entrée sans détail affiche « Aucun détail. »', async () => {
  render(<PatientRecordPage />)
  await screen.findByText('Vaccination antigrippale')
  expect(screen.getByText('Aucun détail.')).toBeTruthy()
})

test("l'écran ne propose aucun champ ni bouton pour modifier le dossier", async () => {
  render(<PatientRecordPage />)
  await screen.findByText('Bilan sanguin')
  expect(document.querySelector('input, textarea, select')).toBeNull()
  expect(screen.queryAllByRole('button')).toHaveLength(0)
})

test('un dossier vide affiche le message prévu', () => {
  render(<RecordList records={[]} />)
  expect(screen.getByRole('status').textContent).toContain('aucune entrée')
})

test("un script dans un dossier s'affiche comme du texte et ne s'exécute pas", () => {
  const attack = '<img src=x onerror="alert(1)">'
  const records: MedicalRecord[] = [
    { id: 1, title: attack, details: attack, created_at: '2026-01-01T10:00:00.000Z' },
  ]
  render(<RecordList records={records} />)
  expect(document.querySelector('img')).toBeNull()
  expect(screen.getAllByText(attack)).toHaveLength(2)
})
