// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import HelpPopup from './HelpPopup.tsx'

afterEach(cleanup)

test("l'aide est cachée, s'ouvre avec l'icône et se ferme avec Échap ou le bouton", () => {
  render(
    <HelpPopup title="Comment faire ?">
      <p>Explication détaillée.</p>
    </HelpPopup>,
  )
  expect(screen.queryByRole('dialog')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: "Afficher l'aide" }))
  expect(screen.getByRole('dialog', { name: 'Comment faire ?' })).toBeTruthy()
  expect(screen.getByText('Explication détaillée.')).toBeTruthy()

  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: "Afficher l'aide" }))
  fireEvent.click(screen.getByRole('button', { name: 'Fermer' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})
