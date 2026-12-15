import type { InputHTMLAttributes } from 'react'
import TextField from './TextField.tsx'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string
}

// Champ adresse e-mail, utilisé par la connexion et l'inscription.
export default function EmailField(props: Props) {
  return (
    <TextField
      // type="text" : un champ "email" cache la position du curseur
      type="text"
      inputMode="email"
      pattern="[^@\s]+@[^@\s]+"
      title="Une adresse e-mail, par exemple nom@exemple.com"
      autoCapitalize="none"
      spellCheck={false}
      {...props}
    />
  )
}
