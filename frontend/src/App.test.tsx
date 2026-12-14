// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test } from 'vitest'
import App from './App.tsx'

afterEach(cleanup)

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

test('une adresse inconnue renvoie vers la connexion', () => {
  renderAt('/nimporte-quoi')
  expect(screen.getByRole('heading', { name: 'Connexion' })).toBeTruthy()
})

test("l'inscription ne permet pas de choisir un rôle", () => {
  renderAt('/inscription')
  const fields = [...document.querySelectorAll('input, select')].map((el) => el.getAttribute('name'))
  expect(fields).toEqual(['name', 'email', 'password', 'password_confirmation'])
})

test('des mots de passe différents sont signalés', () => {
  renderAt('/inscription')
  fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'abcdefghijkl' } })
  fireEvent.change(screen.getByLabelText('Confirmer le mot de passe'), { target: { value: 'autre' } })
  expect(screen.getByRole('alert').textContent).toContain('différents')
})
