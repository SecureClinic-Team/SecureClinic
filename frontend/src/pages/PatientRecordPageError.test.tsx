// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import PatientRecordPage from './PatientRecordPage.tsx'

// On simule une panne du serveur, avec un message technique sensible.
vi.mock('../api/records.ts', () => ({
  listRecords: () => Promise.reject(new Error('SQLSTATE[42S02]: table patient_records introuvable')),
}))

afterEach(cleanup)

test('une panne affiche le message générique, jamais le détail technique', async () => {
  render(<PatientRecordPage />)
  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toBe('Une erreur est survenue. Réessayez plus tard.')
  expect(document.body.textContent).not.toContain('SQLSTATE')
})
