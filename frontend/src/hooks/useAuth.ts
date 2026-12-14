import { useCallback, useEffect, useRef, useState } from 'react';
import {
  authApi,
  type AuthUser,
  type LoginInput,
  type RegisterInput,
} from '../api/auth';
import { ApiError, getErrorMessage } from '../api/http';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'error';
export type AuthField = 'login' | 'password' | 'passwordConfirm';

export type AuthActionResult =
  | { ok: true }
  | { ok: false; error: string; field?: AuthField };

export function useAuth() {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const requestRef = useRef(0);

  const reload = useCallback(async () => {
    const requestId = ++requestRef.current;
    setStatus('loading');
    setError(null);

    try {
      const currentUser = await authApi.me();
      if (!mountedRef.current || requestId !== requestRef.current) {
        return;
      }
      setUser(currentUser);
      setStatus('authenticated');
    } catch (caught) {
      if (!mountedRef.current || requestId !== requestRef.current) {
        return;
      }
      if (caught instanceof ApiError && caught.status === 401) {
        setUser(null);
        setStatus('anonymous');
        return;
      }
      setUser(null);
      setError(getErrorMessage(caught));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void reload();

    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
    };
  }, [reload]);

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthActionResult> => {
      setError(null);
      try {
        const createdUser = await authApi.register(input);
        if (mountedRef.current) {
          setUser(createdUser);
          setStatus('authenticated');
        }
        return { ok: true };
      } catch (caught) {
        const message = getErrorMessage(caught);
        return {
          ok: false,
          error: message,
          field:
            caught instanceof ApiError && caught.status === 409
              ? 'login'
              : undefined,
        };
      }
    },
    [],
  );

  const login = useCallback(
    async (input: LoginInput): Promise<AuthActionResult> => {
      setError(null);
      try {
        const loggedInUser = await authApi.login(input);
        if (mountedRef.current) {
          setUser(loggedInUser);
          setStatus('authenticated');
        }
        return { ok: true };
      } catch (caught) {
        return { ok: false, error: getErrorMessage(caught) };
      }
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authApi.logout();
    } catch {
      // Даже если сервер недоступен, выходим из аккаунта в интерфейсе.
    }
    if (mountedRef.current) {
      requestRef.current += 1;
      setUser(null);
      setStatus('anonymous');
      setError(null);
    }
  }, []);

  const expireSession = useCallback(() => {
    requestRef.current += 1;
    setUser(null);
    setStatus('anonymous');
    setError(null);
  }, []);

  return {
    status,
    user,
    error,
    reload,
    register,
    login,
    logout,
    expireSession,
  };
}
