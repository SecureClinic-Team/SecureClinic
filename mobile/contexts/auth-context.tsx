import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { getCurrentUser, loginWithPassword, logoutFromServer, registerPatient } from '@/services/auth';
import { secureToken } from '@/services/secure-token';
import type { User } from '@/types/api';
import { ApiError } from '@/utils/errors';

type AuthContextValue = {
  isRestoring: boolean;
  token: string | null;
  user: User | null;
  restoreMessage: string | null;
  login: (email: string, password: string, mfaCode?: string) => Promise<void>;
  register: (name: string, email: string, password: string, passwordConfirmation: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [isRestoring, setIsRestoring] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const savedToken = await secureToken.get();
        if (!savedToken) return;

        try {
          const currentUser = await getCurrentUser(savedToken);
          if (!active) return;
          if (currentUser.role && currentUser.role !== 'patient') {
            await logoutFromServer(savedToken).catch(() => undefined);
            await secureToken.remove();
            setRestoreMessage('Cette application est réservée aux comptes patients.');
            return;
          }
          setToken(savedToken);
          setUser(currentUser);
        } catch (error) {
          if (!active) return;
          if (error instanceof ApiError && error.status === 401) {
            await secureToken.remove();
          } else {
            setRestoreMessage(error instanceof Error ? error.message : 'Session impossible à vérifier.');
          }
        }
      } catch {
        if (active) setRestoreMessage('Le stockage sécurisé est indisponible sur cet appareil.');
      } finally {
        if (active) setIsRestoring(false);
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const establishSession = useCallback(async (accessToken: string) => {
    await secureToken.set(accessToken);
    try {
      const currentUser = await getCurrentUser(accessToken);
      if (currentUser.role && currentUser.role !== 'patient') {
        await logoutFromServer(accessToken).catch(() => undefined);
        throw new Error('Cette application est réservée aux comptes patients.');
      }
      setToken(accessToken);
      setUser(currentUser);
    } catch (error) {
      await secureToken.remove();
      throw error;
    }
  }, []);

  const login = useCallback(async (email: string, password: string, mfaCode?: string) => {
    setRestoreMessage(null);
    const result = await loginWithPassword(email, password, mfaCode);
    await establishSession(result.token);
  }, [establishSession]);

  const register = useCallback(async (name: string, email: string, password: string, passwordConfirmation: string) => {
    setRestoreMessage(null);
    const result = await registerPatient(name, email, password, passwordConfirmation);
    await establishSession(result.token);
  }, [establishSession]);

  const logout = useCallback(async () => {
    try {
      if (token) {
        try {
          await logoutFromServer(token);
        } catch {
          // Always clear the local session, including when the device is offline.
        }
      }
    } finally {
      try {
        await secureToken.remove();
      } finally {
        setToken(null);
        setUser(null);
        setRestoreMessage(null);
      }
    }
  }, [token]);

  const value = useMemo(
    () => ({ isRestoring, token, user, restoreMessage, login, register, logout }),
    [isRestoring, token, user, restoreMessage, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth doit être utilisé dans AuthProvider.');
  return value;
}
