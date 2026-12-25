import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, setUnauthorizedHandler } from '../services/api';
import {
  TOKEN_KEY,
  clearSession,
  getStoredUser,
  getToken,
  saveSession,
  saveUser,
} from '../services/session';
import { closeAllMatchSockets } from '../services/websocket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (getToken() ? getStoredUser() : null));
  const [token, setToken] = useState(getToken);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const logout = useCallback(() => {
    clearSession();
    closeAllMatchSockets();
    setToken(null);
    setUser(null);
  }, []);

  const startSession = useCallback((authData) => {
    saveSession(authData);
    setToken(authData.token);
    setUser(authData.user);
    return authData.user;
  }, []);

  const login = useCallback(
    async (email, password) => startSession(await authApi.login({ email, password })),
    [startSession]
  );

  const signup = useCallback(
    async (name, email, password) => startSession(await authApi.signup({ name, email, password })),
    [startSession]
  );

  // The API layer reports when the server rejects the current token (expired or revoked)
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Re-validate a restored token. A 401 ends the session via the handler above;
  // network or server errors keep it, so an outage does not log anyone out.
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    authApi.me()
      .then((profile) => {
        if (!active) return;
        setUser(profile);
        saveUser(profile);
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  // Follow logins and logouts made in other tabs (key is null when storage is cleared)
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== TOKEN_KEY && event.key !== null) return;
      const nextToken = getToken();
      if (!nextToken) {
        logout();
        return;
      }
      setUser(getStoredUser());
      setToken(nextToken);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [logout]);

  const value = useMemo(() => ({
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    isAdmin: Boolean(token) && user?.role?.toLowerCase() === 'admin',
    login,
    signup,
    logout,
  }), [user, token, loading, login, signup, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
