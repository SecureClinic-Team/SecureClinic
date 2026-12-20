import { ApiError, messageForStatus } from '@/utils/errors';

function apiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

  if (!configured) {
    throw new ApiError(0, "L'adresse de l'API n'est pas configurée.");
  }

  let parsed: URL;
  try {
    parsed = new URL(configured);
  } catch {
    throw new ApiError(0, "L'adresse de l'API est invalide.");
  }

  const localHosts = new Set(['localhost', '127.0.0.1', '10.0.2.2']);
  if (!__DEV__ && parsed.protocol !== 'https:') {
    throw new ApiError(0, 'Une connexion HTTPS est requise.');
  }
  if (__DEV__ && parsed.protocol !== 'https:' && !localHosts.has(parsed.hostname)) {
    // LAN addresses are useful for testing a physical device against a local API.
    if (!/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(parsed.hostname)) {
      throw new ApiError(0, 'Utilisez HTTPS ou une adresse locale pour le serveur de développement.');
    }
  }

  return `${configured}/api`;
}

export function apiUrl(path: string): string {
  return `${apiBaseUrl()}${path}`;
}

export async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'DELETE';
    token?: string;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0);
  }

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = undefined;
    }
    if (response.status === 401 || response.status === 403) {
      throw new ApiError(response.status, messageForStatus(response.status), payload);
    }
    throw new ApiError(response.status, messageForStatus(response.status), payload);
  }

  if (response.status === 204) return undefined as T;

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError(0, 'Le serveur a renvoyé une réponse illisible.');
  }
}
