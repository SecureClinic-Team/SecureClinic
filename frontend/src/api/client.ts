// Le seul endroit du front qui parle à l'API.
// Les écrans appellent request() : si l'adresse ou le format changent,
// on ne modifie que ce fichier.

// Message générique : on n'affiche jamais le détail d'une erreur du serveur.
export const GENERIC_ERROR = 'Une erreur est survenue. Réessayez plus tard.'

// Erreur de l'API. Son message reste générique : on ne l'affiche jamais tel quel.
// Le code et le corps servent seulement au code (par exemple : « code MFA demandé »).
export class ApiError extends Error {
  status: number
  body: unknown
  constructor(status: number, body: unknown) {
    super(GENERIC_ERROR)
    this.status = status
    this.body = body
  }
}

// Le jeton reçu à la connexion (l'API donne un jeton Bearer, pas un cookie).
// Il reste en mémoire seulement : jamais dans localStorage. Recharger la page
// déconnecte, comme pour l'utilisateur dans AuthProvider.
let token: string | null = null

export function setToken(newToken: string | null) {
  token = newToken
}

// Envoie l'appel avec le jeton. Toute erreur (réseau ou refus du serveur)
// donne le même message générique.
async function send(path: string, options: RequestInit, accept: string): Promise<Response> {
  const headers: Record<string, string> = { Accept: accept }
  if (token) headers.Authorization = `Bearer ${token}`
  // Un envoi de fichier (FormData) fixe lui-même son type : le navigateur ajoute la bonne frontière.
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: { ...headers, ...options.headers },
    })
  } catch {
    throw new Error(GENERIC_ERROR)
  }

  if (!response.ok) throw new ApiError(response.status, await response.json().catch(() => null))
  return response
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await send(path, options, 'application/json')
  return response.json() as Promise<T>
}

// Télécharge un PDF. Un lien simple ne marcherait pas : le jeton doit partir
// dans l'en-tête. On vérifie aussi que le serveur renvoie bien un PDF.
export async function requestPdf(path: string): Promise<Blob> {
  const response = await send(path, {}, 'application/pdf')
  const file = await response.blob()
  if (file.type !== 'application/pdf') throw new Error(GENERIC_ERROR)
  return file
}
