// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test } from 'vitest'
import AuthProvider from '../auth/AuthProvider.tsx'
import LoginPage from '../pages/LoginPage.tsx'
import LangProvider from './LangProvider.tsx'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

function renderLogin() {
  render(
    <LangProvider>
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    </LangProvider>,
  )
}

function chooseLanguage(code: string) {
  const names: Record<string, string> = { fr: 'Français', en: 'English', ar: 'العربية' }
  fireEvent.click(screen.getByRole('button', { name: names[code] }))
}

test('le français est la langue par défaut, de gauche à droite', () => {
  renderLogin()
  expect(screen.getByRole('heading', { name: 'Connexion' })).toBeTruthy()
  expect(document.documentElement.lang).toBe('fr')
  expect(document.documentElement.dir).toBe('ltr')
})

test("l'anglais change les textes", () => {
  renderLogin()
  chooseLanguage('en')
  expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy()
  expect(document.documentElement.lang).toBe('en')
})

test("l'arabe se lit de droite à gauche et le choix est gardé", () => {
  renderLogin()
  chooseLanguage('ar')
  expect(screen.getByRole('heading', { name: 'تسجيل الدخول' })).toBeTruthy()
  expect(document.documentElement.dir).toBe('rtl')
  expect(localStorage.getItem('lang')).toBe('ar')
})
