import { useId, useRef, useState, type InputHTMLAttributes } from 'react'
import { useLang } from '../i18n/useLang.ts'
import useSmoothCaret from './useSmoothCaret.ts'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
}

// Un champ de formulaire avec son libellé. Tous les champs sont obligatoires.
// Un champ « password » reçoit un bouton pour afficher ou masquer ce qu'on tape.
export default function TextField({ label, hint, ...inputProps }: Props) {
  const id = useId()
  const { t } = useLang()
  const hintId = `${id}-hint`
  const inputRef = useRef<HTMLInputElement>(null)
  const caretRef = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(false)
  const isPassword = inputProps.type === 'password'
  useSmoothCaret(inputRef, caretRef)

  return (
    <div className={isPassword ? 'field has-toggle' : 'field'}>
      <label htmlFor={id}>{t(label)}</label>
      <input
        ref={inputRef}
        id={id}
        aria-describedby={hint ? hintId : undefined}
        required
        {...inputProps}
        type={isPassword && visible ? 'text' : inputProps.type}
      />
      <span ref={caretRef} className="caret" aria-hidden="true" />
      {isPassword && (
        <button
          type="button"
          className="toggle-password"
          aria-label={visible ? t('Masquer le mot de passe') : t('Afficher le mot de passe')}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M3 3l18 18" />}
          </svg>
        </button>
      )}
      {hint && (
        <p id={hintId} className="hint">
          {t(hint)}
        </p>
      )}
    </div>
  )
}
