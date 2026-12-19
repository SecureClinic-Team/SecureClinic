// Le seul endroit du front qui parle à l'API.
// Les écrans appellent request() : si l'adresse ou le format changent,
// on ne modifie que ce fichier.

// Message générique : on n'affiche jamais le détail d'une erreur du serveur.
export const GENERIC_ERROR = 'Une erreur est survenue. Réessayez plus tard.'

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: { Accept: 'application/json', ...options.headers },
      // Envoie le cookie de session (HttpOnly) avec chaque appel.
      // TODO : confirmer cookie ou jeton avec Noura et Bachir.
      credentials: 'include',
    })
  } catch {
    throw new Error(GENERIC_ERROR)
  }

  if (!response.ok) throw new Error(GENERIC_ERROR)
  return response.json() as Promise<T>
}
