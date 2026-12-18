import { useEffect, useState } from 'react'
import { GENERIC_ERROR } from '../api/client.ts'

// Charge des données pour un écran, une fois à l'ouverture, puis à chaque reload().
// Toute erreur donne le même message générique, jamais le détail du serveur.
export default function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    load()
      .then(setData)
      .catch(() => setError(GENERIC_ERROR))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on recharge seulement quand version change
  }, [version])

  return { data, error, reload: () => setVersion((v) => v + 1) }
}
