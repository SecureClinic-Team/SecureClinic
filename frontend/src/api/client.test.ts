import { afterEach, expect, test, vi } from 'vitest'
import { GENERIC_ERROR, request, setToken } from './client.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  setToken(null)
})

test('le jeton est envoyé en Bearer, sans cookie', async () => {
  const fetchMock = vi.fn(async () => Response.json({}))
  vi.stubGlobal('fetch', fetchMock)
  setToken('abc123')
  await request('/records')
  const [, options] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
  expect((options.headers as Record<string, string>).Authorization).toBe('Bearer abc123')
  expect(options.credentials).toBeUndefined()
})

test("sans jeton, aucun en-tête Authorization n'est envoyé", async () => {
  const fetchMock = vi.fn(async () => Response.json({}))
  vi.stubGlobal('fetch', fetchMock)
  await request('/health')
  const [, options] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
  expect((options.headers as Record<string, string>).Authorization).toBeUndefined()
})

test("une erreur du serveur donne toujours le message générique", async () => {
  const detail = 'SQLSTATE[42S02]: table users introuvable'
  vi.stubGlobal('fetch', async () => new Response(detail, { status: 500 }))
  await expect(request('/records')).rejects.toThrow(GENERIC_ERROR)
})

test('un réseau coupé donne le message générique', async () => {
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('Failed to fetch')
  })
  await expect(request('/records')).rejects.toThrow(GENERIC_ERROR)
})

test('un appel réussi renvoie les données', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ status: 'ok' }))
  expect(await request('/health')).toEqual({ status: 'ok' })
})
