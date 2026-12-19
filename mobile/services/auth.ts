import { request } from '@/services/api';
import type { User } from '@/types/api';
import { ApiError } from '@/utils/errors';

type LoginResponse = {
  token: string;
  token_type: string;
  user: User;
};

export async function loginWithPassword(email: string, password: string) {
  let result: LoginResponse;
  try {
    result = await request<LoginResponse>('/login', {
      method: 'POST',
      body: { email, password },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new ApiError(401, 'Adresse e-mail ou mot de passe invalide.');
    }
    throw error;
  }

  if (typeof result.token !== 'string' || !result.token || typeof result.token_type !== 'string' || result.token_type.toLowerCase() !== 'bearer') {
    throw new Error("Le serveur d'authentification a renvoyé un format inattendu.");
  }

  return result;
}

export function getCurrentUser(token: string) {
  return request<User>('/user', { token });
}
