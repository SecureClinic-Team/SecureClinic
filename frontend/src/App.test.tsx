// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router'
import { afterEach, expect, test } from 'vitest'
import App from './App.tsx'
import AuthProvider from './auth/AuthProvider.tsx'
import { homePathOf, ROLE_LABELS, type Role } from './auth/screens.ts'
import { useAuth } from './auth/useAuth.ts'

afterEach(cleanup)

// Bouton de test pour changer d'adresse comme le ferait un utilisateur.
function GoTo({ path }: { path: string }) {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(path)}>
      aller à {path}
    </button>
  )
}

// Bouton de test : entre avec un compte du rôle donné, sans passer par la vraie connexion.
function TestSignIn({ role }: { role: Role }) {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => {
        signIn({ name: 'Compte de test', role })
        navigate(homePathOf(role))
      }}
    >
      entrer comme {ROLE_LABELS[role]}
    </button>
  )
}

function renderAt(path: string, role?: Role) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
        <GoTo path="/admin/comptes" />
        {role && <TestSignIn role={role} />}
      </AuthProvider>
    </MemoryRouter>,
  )
}

function signInAs(role: Role) {
  renderAt('/connexion', role)
  fireEvent.click(screen.getByRole('button', { name: `entrer comme ${ROLE_LABELS[role]}` }))
}

test('une adresse inconnue affiche la page introuvable', () => {
  renderAt('/nimporte-quoi')
  expect(screen.getByRole('heading', { name: 'Page introuvable' })).toBeTruthy()
})

test('la racine envoie un visiteur vers la connexion', () => {
  renderAt('/')
  expect(screen.getByRole('heading', { name: 'Connexion' })).toBeTruthy()
})

test("l'inscription ne permet pas de choisir un rôle", () => {
  renderAt('/inscription')
  const fields = [...document.querySelectorAll('form input, form select')].map((el) => el.getAttribute('name'))
  expect(fields).toEqual(['name', 'email', 'password', 'password_confirmation'])
})

test('des mots de passe différents sont signalés', () => {
  renderAt('/inscription')
  fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'abcdefghijkl' } })
  fireEvent.change(screen.getByLabelText('Confirmer le mot de passe'), { target: { value: 'autre' } })
  expect(screen.getByRole('alert').textContent).toContain('différents')
})

test('un visiteur non connecté ne voit pas un écran protégé', () => {
  renderAt('/patient/rendez-vous')
  expect(screen.getByRole('heading', { name: 'Connexion' })).toBeTruthy()
})

test("un patient arrive sur son accueil et son menu n'a que ses écrans", () => {
  signInAs('patient')
  expect(screen.getByRole('heading', { name: 'Mes rendez-vous' })).toBeTruthy()
  const menu = screen.getByRole('navigation', { name: 'Menu principal' })
  expect(menu.textContent).toContain('Mon dossier')
  expect(menu.textContent).not.toContain("Journal d'audit")
})

test("un patient qui ouvre un écran d'administrateur est refusé", () => {
  signInAs('patient')
  fireEvent.click(screen.getByRole('button', { name: 'aller à /admin/comptes' }))
  expect(screen.getByRole('heading', { name: 'Accès refusé' })).toBeTruthy()
})

test('se déconnecter ramène à la connexion', () => {
  signInAs('medecin')
  fireEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }))
  expect(screen.getByRole('heading', { name: 'Connexion' })).toBeTruthy()
})

test('sur petit écran, le bouton Menu ouvre la liste des écrans', () => {
  signInAs('secretaire')
  expect(screen.queryByRole('navigation', { name: 'Menu mobile' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
  const menu = screen.getByRole('navigation', { name: 'Menu mobile' })
  expect(menu.textContent).toContain('Patients')
})

test('chaque rôle a son écran « Mon profil » dans le menu', () => {
  for (const role of ['patient', 'medecin', 'secretaire', 'admin'] as const) {
    signInAs(role)
    expect(screen.getByRole('navigation', { name: 'Menu principal' }).textContent).toContain('Mon profil')
    cleanup()
  }
})
