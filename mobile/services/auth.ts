import { request } from '@/services/api';
import type { User } from '@/types/api';
import { ApiError } from '@/utils/errors';

type LoginResponse = {
  token: string;
  token_type: string;
  user: User;
};

export async function loginWithPassword(email: string, password: string, mfaCode?: string) {
  let result: LoginResponse;
  try {
    result = await request<LoginResponse>('/login', {
      method: 'POST',
      body: { email, password, ...(mfaCode ? { mfa_code: mfaCode } : {}) },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && !mfaCode && !isMfaChallenge(error.payload)) {
      throw new ApiError(401, 'Adresse e-mail ou mot de passe invalide.');
    }
    throw error;
  }

  if (typeof result.token !== 'string' || !result.token || typeof result.token_type !== 'string' || result.token_type.toLowerCase() !== 'bearer') {
    throw new Error("Le serveur d'authentification a renvoyé un format inattendu.");
  }

  return result;
}

export async function registerPatient(name: string, email: string, password: string, passwordConfirmation: string) {
  const result = await request<LoginResponse>('/register', {
    method: 'POST',
    body: { name, email, password, password_confirmation: passwordConfirmation },
  });

  if (typeof result.token !== 'string' || !result.token || result.token_type?.toLowerCase() !== 'bearer') {
    throw new Error("Le serveur d'inscription a renvoyé un format inattendu.");
  }

  return result;
}

export function logoutFromServer(token: string) {
  return request<{ message: string }>('/logout', { method: 'POST', token });
}

export function getCurrentUser(token: string) {
  return request<User>('/user', { token });
}

function isMfaChallenge(payload: unknown): boolean {
  return typeof payload === 'object' && payload !== null && 'requires_mfa_code' in payload && payload.requires_mfa_code === true;
}
