import { beforeEach, expect, test } from 'vitest'
import {
  bookAppointment,
  canCancel,
  cancelAppointment,
  listAppointments,
  listSlots,
  resetFakeAppointments,
  type Appointment,
} from './appointments.ts'

beforeEach(resetFakeAppointments)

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

test('annuler un rendez-vous dans moins de 24 h est refusé', async () => {
  const soon = (await listAppointments()).find((a) => !canCancel(a) && a.status === 'planned' && new Date(a.startsAt) > new Date())
  await expect(cancelAppointment(soon!.id)).rejects.toThrow()
})

test('réserver un créneau le retire des créneaux libres', async () => {
  const [first] = await listSlots(1)
  await bookAppointment(1, first)
  expect(await listSlots(1)).not.toContain(first)
})

test("on ne peut pas réserver un créneau qui n'est pas proposé", async () => {
  await expect(bookAppointment(1, '2020-01-01T09:00:00.000Z')).rejects.toThrow()
})
