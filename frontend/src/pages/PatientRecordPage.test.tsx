// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { MedicalRecord } from '../api/records.ts'
import RecordList from '../components/RecordList.tsx'
import PatientRecordPage from './PatientRecordPage.tsx'

// Un faux serveur qui répond comme GET /api/records de Bachir (ordre quelconque).
beforeEach(() => {
  vi.stubGlobal('fetch', async () =>
    Response.json({
      data: [
        { id: 2, title: 'Bilan sanguin', details: 'Résultats normaux.', doctor: 'Dr Amina Benali', created_at: '2026-09-14T08:15:00Z' },
        { id: 3, title: 'Vaccination antigrippale', details: null, doctor: null, created_at: '2026-11-20T09:30:00Z' },
        { id: 1, title: 'Consultation de médecine générale', details: 'Tension normale.', doctor: 'Dr Amina Benali', created_at: '2026-06-02T10:00:00Z' },
      ],
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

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

test("le patient ajoute sa propre entrée : titre et détails partent vers POST /records", async () => {
  const sent: { url: string; body: string }[] = []
  vi.stubGlobal('fetch', async (url: string, options: RequestInit = {}) => {
    if (options.method === 'POST') {
      sent.push({ url, body: String(options.body) })
      return Response.json({ data: {} }, { status: 201 })
    }
    return Response.json({ data: [] })
  })
  render(<PatientRecordPage />)
  await screen.findByRole('status')
  fireEvent.change(screen.getByLabelText('Titre'), { target: { value: ' Allergie ' } })
  fireEvent.change(screen.getByLabelText('Détails'), { target: { value: 'Pénicilline.' } })
  fireEvent.submit(screen.getByRole('button', { name: 'Ajouter à mon dossier' }).closest('form')!)
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0].url).toBe('/api/records')
  expect(JSON.parse(sent[0].body)).toEqual({ title: 'Allergie', details: 'Pénicilline.' })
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
