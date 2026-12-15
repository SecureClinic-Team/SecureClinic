import { afterEach, expect, test, vi } from 'vitest'
import { GENERIC_ERROR, request } from './client.ts'

afterEach(() => vi.unstubAllGlobals())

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
