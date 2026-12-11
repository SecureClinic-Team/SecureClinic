import { useId, useRef, type InputHTMLAttributes } from 'react'
import useSmoothCaret from './useSmoothCaret.ts'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
}

// Un champ de formulaire avec son libellé. Tous les champs sont obligatoires.
export default function TextField({ label, hint, ...inputProps }: Props) {
  const id = useId()
  const hintId = `${id}-hint`
  const inputRef = useRef<HTMLInputElement>(null)
  const caretRef = useRef<HTMLSpanElement>(null)
  useSmoothCaret(inputRef, caretRef)

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        ref={inputRef}
        id={id}
        aria-describedby={hint ? hintId : undefined}
        required
        {...inputProps}
      />
      <span ref={caretRef} className="caret" aria-hidden="true" />
      {hint && (
        <p id={hintId} className="hint">
          {hint}
        </p>
      )}
    </div>
  )
}
