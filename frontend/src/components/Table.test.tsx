// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import Table from './Table.tsx'

afterEach(cleanup)

test('un tableau vide affiche le message prévu', () => {
  render(<Table caption="Patients" columns={['Nom']} rows={[]} emptyText="Aucun patient" />)
  expect(screen.getByRole('status').textContent).toBe('Aucun patient')
})

test("un script dans une donnée s'affiche comme du texte et ne s'exécute pas", () => {
  const attaque = '<img src=x onerror="alert(1)">'
  render(<Table caption="Patients" columns={['Nom']} rows={[[attaque]]} emptyText="Aucun" />)
  expect(screen.getByRole('cell').textContent).toBe(attaque)
  expect(document.querySelector('img')).toBeNull()
})
