import { afterEach, expect, test, vi } from 'vitest'
import {
  bookAppointment,
  canCancel,
  cancelAppointment,
  listAppointments,
  type Appointment,
} from './appointments.ts'

afterEach(() => vi.unstubAllGlobals())

const HOUR = 60 * 60 * 1000

function appointmentIn(hours: number, status: Appointment['status'] = 'planned'): Appointment {
  const startsAt = new Date(Date.now() + hours * HOUR).toISOString()
  return { id: 1, doctor: 'Dr Test', specialty: 'Test', startsAt, status }
}

test("on peut annuler s'il reste plus de 24 h", () => {
  expect(canCancel(appointmentIn(48))).toBe(true)
})

test("on ne peut pas annuler s'il reste moins de 24 h", () => {
  expect(canCancel(appointmentIn(5))).toBe(false)
})

test('on ne peut pas annuler un rendez-vous passé ou déjà annulé', () => {
  expect(canCancel(appointmentIn(-48))).toBe(false)
  expect(canCancel(appointmentIn(72, 'cancelled'))).toBe(false)
})

test("la liste de l'API est convertie et triée par date", async () => {
  vi.stubGlobal('fetch', async () =>
    Response.json({
      data: [
        { id: 2, doctor_id: 9, doctor: 'Dr B', specialty: 'Cardiologie', starts_at: '2026-12-22T09:00:00Z', status: 'planned' },
        { id: 1, doctor_id: 9, doctor: 'Dr B', specialty: 'Cardiologie', starts_at: '2026-12-20T09:00:00Z', status: 'cancelled' },
      ],
    }),
  )
  const list = await listAppointments()
  expect(list.map((a) => a.id)).toEqual([1, 2])
  expect(list[0]).toEqual({ id: 1, doctor: 'Dr B', specialty: 'Cardiologie', startsAt: '2026-12-20T09:00:00Z', status: 'cancelled' })
})

test("réserver envoie seulement le médecin et l'heure, jamais le patient", async () => {
  const fetchMock = vi.fn(async () => Response.json({ data: {} }, { status: 201 }))
  vi.stubGlobal('fetch', fetchMock)
  await bookAppointment(3, '2026-12-20T09:00:00Z')
  const [url, options] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
  expect(url).toBe('/api/appointments')
  expect(options.method).toBe('POST')
  expect(JSON.parse(options.body as string)).toEqual({ doctor_id: 3, starts_at: '2026-12-20T09:00:00Z' })
})

test('annuler appelle DELETE sur ce rendez-vous', async () => {
  const fetchMock = vi.fn(async () => Response.json({ data: {} }))
  vi.stubGlobal('fetch', fetchMock)
  await cancelAppointment(7)
  const [url, options] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
  expect(url).toBe('/api/appointments/7')
  expect(options.method).toBe('DELETE')
})

test("un refus du serveur (ex. 422) donne l'erreur générique", async () => {
  vi.stubGlobal('fetch', async () => Response.json({ message: 'détail serveur' }, { status: 422 }))
  await expect(cancelAppointment(7)).rejects.toThrow('Une erreur est survenue. Réessayez plus tard.')
})
