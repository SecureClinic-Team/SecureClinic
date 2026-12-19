import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import type { Screen } from '../auth/screens.ts'
import { useLang } from '../i18n/useLang.ts'

// Menu en « pilule » : une pastille blanche glisse sous l'écran survolé
// et revient sur l'écran courant quand la souris part.
export default function PillNav({ items }: { items: Screen[] }) {
  const { pathname } = useLocation()
  const { t } = useLang()
  const listRef = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  const [marker, setMarker] = useState({ left: 0, width: 0 })

  const current = items.findIndex((item) => pathname.startsWith(item.path))
  const target = hovered ?? current

  // Place la pastille sous le lien visé. On recalcule quand la taille change
  // (fenêtre redimensionnée, police chargée).
  useLayoutEffect(() => {
    function place() {
      const link = listRef.current?.querySelectorAll('a')[target]
      if (link) setMarker({ left: link.offsetLeft, width: link.offsetWidth })
    }
    place()
    window.addEventListener('resize', place)
    document.fonts?.ready.then(place)
    return () => window.removeEventListener('resize', place)
  }, [target, items])

  return (
    <nav aria-label={t('Menu principal')} className="pill-nav" onMouseLeave={() => setHovered(null)}>
      <div ref={listRef} className="pill-list">
        {target >= 0 && (
          <span
            aria-hidden="true"
            className="pill-marker"
            style={{ transform: `translateX(${marker.left}px)`, width: marker.width }}
          />
        )}
        {items.map((item, index) => (
          <NavLink
            key={item.path}
            to={item.path}
            onMouseEnter={() => setHovered(index)}
            onFocus={() => setHovered(index)}
            onBlur={() => setHovered(null)}
          >
            {t(item.label)}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
