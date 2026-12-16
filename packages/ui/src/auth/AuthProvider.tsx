import type { Me, SessionView } from '@fairseat/contracts';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import type { ApiClient } from '../lib/api';

interface AuthState {
  user: Me | null;
  ready: boolean;
  api: ApiClient;
  signIn(session: SessionView): Promise<void>;
  signOut(): Promise<void>;
  refresh(): Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

/**
 * Session state for a FairSeat web app. `onSignedIn` lets the fan website register the browser's
 * ticket key right after sign-in.
 */
export function AuthProvider({ api, children, onSignedIn }: { api: ApiClient; children: ReactNode; onSignedIn?: (api: ApiClient) => Promise<void> }) {
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    if (!api.token()) {
      setUser(null);
      setReady(true);
      return;
    }
    try {
      setUser(await api.get<Me>('/auth/me'));
      await onSignedIn?.(api);
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }, [api, onSignedIn]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signIn = useCallback(
    async (s: SessionView) => {
      api.setToken(s.token);
      setUser(s.user);
      await onSignedIn?.(api);
    },
    [api, onSignedIn],
  );

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* already signed out */
    }
    api.setToken(null);
    setUser(null);
  }, [api]);

  return <Ctx.Provider value={{ user, ready, api, signIn, signOut, refresh }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be used inside <AuthProvider>');
  return c;
}
