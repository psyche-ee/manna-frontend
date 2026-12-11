import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { clearActiveProjectId, clearSession, getSession, setSession as persistSession } from './api';
import type { AuthSession } from './types';

interface AuthContextValue {
  session: AuthSession | null;
  signIn: (session: AuthSession) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession());

  useEffect(() => {
    const handleUnauthorized = () => {
      clearActiveProjectId();
      setSessionState(null);
    };

    window.addEventListener('manna:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('manna:unauthorized', handleUnauthorized);
  }, []);

  const signIn = useCallback((nextSession: AuthSession) => {
    persistSession(nextSession);
    setSessionState(nextSession);
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    clearActiveProjectId();
    setSessionState(null);
  }, []);

  const value = useMemo(
    () => ({ session, signIn, signOut }),
    [session, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
