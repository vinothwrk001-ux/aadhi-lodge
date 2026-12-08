import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, {
  refreshAuthSession,
  setApiAccessToken,
  setSessionExpiredHandler
} from '../services/api';

const AuthContext = createContext(null);
const SESSION_HINT_KEY = 'aap_admin_session';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.pathname.startsWith('/admin') &&
      window.localStorage.getItem(SESSION_HINT_KEY) === '1'
    );
  });

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setLoading(false);
    });
    return () => setSessionExpiredHandler(null);
  }, []);

  const bootstrapSession = useCallback(async () => {
    setLoading(true);
    try {
      const data = await refreshAuthSession();
      setUser(data.user);
      window.localStorage.setItem(SESSION_HINT_KEY, '1');
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.localStorage.getItem(SESSION_HINT_KEY) === '1'
    ) {
      bootstrapSession();
    } else {
      setLoading(false);
    }
  }, [bootstrapSession]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const { accessToken, user: userData } = res.data.data;
    setApiAccessToken(accessToken);
    setUser(userData);
    window.localStorage.setItem(SESSION_HINT_KEY, '1');
    return userData;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setApiAccessToken(null);
      setUser(null);
      window.localStorage.removeItem(SESSION_HINT_KEY);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser, bootstrapSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
