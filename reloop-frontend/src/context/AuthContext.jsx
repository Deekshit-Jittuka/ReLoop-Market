import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService.js';
import { TOKEN_KEY } from '../services/api.js';

const AuthContext = createContext(null);
const USER_KEY = 'reloop_user';

export function homePathFor(role) {
  if (role === 'ORGANIZATION') return '/organization';
  if (role === 'SUPPLIER') return '/organization';
  if (role === 'BUYER') return '/organization';
  if (role === 'VERIFIER') return '/verifier';
  return '/';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const saveSession = useCallback((auth) => {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
    setUser(auth.user);
    return auth.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  // Validate a stored token when the app starts.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      return;
    }
    authService
      .me()
      .then((me) => {
        localStorage.setItem(USER_KEY, JSON.stringify(me));
        setUser(me);
      })
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [logout]);

  // The API layer fires this event when the server answers 401 for a signed-in user.
  useEffect(() => {
    window.addEventListener('reloop:unauthorized', logout);
    return () => window.removeEventListener('reloop:unauthorized', logout);
  }, [logout]);

  const login = useCallback(async (email, password) => saveSession(await authService.login(email, password)), [saveSession]);
  const register = useCallback(async (data) => saveSession(await authService.register(data)), [saveSession]);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), login, register, logout, setUser }),
    [user, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
