import { useState } from 'react'
import { useLang } from '../i18n/useLang.ts'

// Choix d'un créneau : un calendrier du mois (les jours avec des créneaux sont actifs),
// puis les heures du jour choisi. Le composant ne réserve rien : il renvoie
// le créneau choisi (date ISO) à l'écran, qui décide quoi en faire.
type Props = {
  slots: string[] // créneaux libres, en date ISO
  value: string // créneau choisi, ou '' s'il n'y en a pas
  onChange: (slot: string) => void
}

const pad = (n: number) => String(n).padStart(2, '0')
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export default function BookingCalendar({ slots, value, onChange }: Props) {
  const { t, locale } = useLang()
  const monthName = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
  const longDay = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })
  const hourOnly = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' })
  // Le 1er janvier 2024 est un lundi : la semaine commence le lundi.
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(new Date(2024, 0, 1 + i)),
  )
  const [now] = useState(() => new Date()) // lu une seule fois : « aujourd'hui » ne change pas pendant l'affichage
  // Les créneaux rangés par jour : { '2026-12-20': ['…T09:00', '…T14:30'] }
  const byDay = new Map<string, string[]>()
  for (const slot of [...slots].sort()) {
    const key = dayKey(new Date(slot))
    byDay.set(key, [...(byDay.get(key) ?? []), slot])
  }

  const sorted = [...slots].sort()
  const firstSlot = sorted.length > 0 ? new Date(sorted[0]) : now
  const lastSlot = sorted.length > 0 ? new Date(sorted[sorted.length - 1]) : now

  const [shownMonth, setShownMonth] = useState<Date | null>(null)
  const [day, setDay] = useState('')
  const month = shownMonth ?? new Date(firstSlot.getFullYear(), firstSlot.getMonth(), 1)
  const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth()
  const canGoBack = monthIndex(month) > monthIndex(now)
  const canGoForward = monthIndex(month) < monthIndex(lastSlot)

  const leading = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells: (Date | null)[] = [
    ...Array<null>(leading).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ]
  const today = dayKey(now)
  const daySlots = byDay.get(day) ?? []

  function move(delta: number) {
    setShownMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))
  }

  function chooseDay(key: string) {
    setDay(key)
    onChange('') // changer de jour efface l'heure choisie
  }

  return (
    <div className="cal">
      <div className="cal-month">
        <div className="cal-head">
          <button type="button" className="cal-nav" aria-label={t('Mois précédent')} disabled={!canGoBack} onClick={() => move(-1)}>
            ‹
          </button>
          <h3 aria-live="polite">{monthName.format(month)}</h3>
          <button type="button" className="cal-nav" aria-label={t('Mois suivant')} disabled={!canGoForward} onClick={() => move(1)}>
            ›
          </button>
        </div>

        <div className="cal-grid">
          {weekdays.map((name, index) => (
            // La clé est la position : en français « M » revient deux fois (mardi, mercredi).
            <span key={index} className="cal-weekday" aria-hidden="true">
              {name}
            </span>
          ))}
          {cells.map((date, index) => {
            if (!date) return <span key={`empty-${index}`} />
            const key = dayKey(date)
            const count = byDay.get(key)?.length ?? 0
            return (
              <button
                key={key}
                type="button"
                className={key === today ? 'cal-day is-today' : 'cal-day'}
                disabled={count === 0}
                aria-pressed={key === day}
                aria-label={`${longDay.format(date)}, ${count === 0 ? t('aucun créneau') : count === 1 ? t('1 créneau') : t('{n} créneaux', { n: count })}`}
                onClick={() => chooseDay(key)}
              >
                {date.getDate()}
                {count > 0 && <span className="cal-dot" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </div>

      <div className="cal-times">
        <h3>{t('Heures disponibles')}</h3>
        {day === '' ? (
          <p className="hint">{t('Choisissez un jour dans le calendrier.')}</p>
        ) : (
          <div role="radiogroup" aria-label={t('Heures du {date}', { date: longDay.format(new Date(day + 'T12:00')) })} className="cal-slots">
            {daySlots.map((slot) => (
              <button
                key={slot}
                type="button"
                role="radio"
                className="cal-slot"
                aria-checked={slot === value}
                onClick={() => onChange(slot)}
              >
                {hourOnly.format(new Date(slot))}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
