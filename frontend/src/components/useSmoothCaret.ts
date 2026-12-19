import { useEffect, type RefObject } from 'react'

// Largeur du texte tel que le champ l'affiche (points masqués compris pour un
// mot de passe) : on le recopie un instant dans un champ invisible de même type.
function textWidth(input: HTMLInputElement, text: string) {
  const { fontFamily, fontSize, fontWeight, letterSpacing } = getComputedStyle(input)
  const ruler = document.createElement('input')
  ruler.type = input.type
  ruler.autocomplete = 'off'
  ruler.tabIndex = -1
  ruler.value = text
  Object.assign(ruler.style, {
    position: 'absolute',
    visibility: 'hidden',
    width: '0',
    padding: '0',
    border: '0',
    fontFamily,
    fontSize,
    fontWeight,
    letterSpacing,
  })
  document.body.append(ruler)
  const width = text ? ruler.scrollWidth : 0
  ruler.remove()
  return width
}

// Remplace le curseur du navigateur par un trait qui glisse d'une position à
// l'autre. Sans JavaScript ou hors du champ, le curseur normal reste.
// shortcut: texte de gauche à droite uniquement (en arabe, le curseur du navigateur reste).
export default function useSmoothCaret(
  inputRef: RefObject<HTMLInputElement | null>,
  caretRef: RefObject<HTMLSpanElement | null>,
) {
  useEffect(() => {
    const input = inputRef.current
    const caret = caretRef.current
    if (!input || !caret) return

    let frame = 0

    function place() {
      if (!input || !caret) return
      const { selectionStart, selectionEnd } = input
      // Pas de curseur hors du champ ni pendant une sélection de texte
      const rtl = getComputedStyle(input).direction === 'rtl'
      const visible =
        !rtl && document.activeElement === input && selectionStart !== null && selectionStart === selectionEnd
      input.classList.toggle('has-caret', visible)
      if (!visible) {
        caret.classList.remove('on')
        return
      }

      const style = getComputedStyle(input)
      const start = parseFloat(style.paddingLeft) || 0
      const end = input.clientWidth - (parseFloat(style.paddingRight) || 0)
      const x = start + textWidth(input, input.value.slice(0, selectionStart)) - input.scrollLeft
      const left = input.offsetLeft + input.clientLeft + Math.min(Math.max(x, start), end)
      const top = input.offsetTop + (input.offsetHeight - caret.offsetHeight) / 2
      caret.style.transform = `translate(${left}px, ${top}px)`

      // Au premier affichage, on se place sans glisser depuis l'ancien endroit
      if (!caret.classList.contains('on')) {
        void caret.offsetWidth
        caret.classList.add('on')
      }
    }

    // Attendre une image : le navigateur met d'abord à jour le défilement du champ
    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(place)
    }

    const events = ['input', 'focus', 'blur', 'keyup', 'pointerup', 'scroll']
    events.forEach((name) => input.addEventListener(name, schedule))
    document.addEventListener('selectionchange', schedule)
    window.addEventListener('resize', schedule)

    return () => {
      cancelAnimationFrame(frame)
      events.forEach((name) => input.removeEventListener(name, schedule))
      document.removeEventListener('selectionchange', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [inputRef, caretRef])
}
