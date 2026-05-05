/**
 * context/AuthContext.tsx — Global authentication state
 *
 * Provides:
 *   user    — the currently logged-in User object (null if not logged in)
 *   token   — the JWT string stored in localStorage (null if not logged in)
 *   loading — true while the initial /users/me fetch is in progress
 *   login   — calls POST /auth/login, stores the token, triggers user fetch
 *   logout  — clears token and user from state and localStorage
 *
 * On mount, if a token exists in localStorage, it fetches /users/me to
 * rehydrate the user object without requiring a new login.
 *
 * logout() is wrapped in useCallback to keep a stable reference so it
 * can safely be used in the useEffect dependency array without causing
 * infinite re-renders.
 */

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import api from '../services/api';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true); // Start true to prevent flash of unauthenticated UI

  // Stable logout function — safe to use in useEffect dependencies
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

  // On mount (or when token changes), fetch the user profile to rehydrate state
  useEffect(() => {
    if (!token) { setLoading(false); return; }

    api.get('/users/me')
      .then((res) => setUser(res.data.data))
      .catch((err) => {
        // Only force logout on actual auth errors (401/403), not network issues
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          logout();
        }
      })
      .finally(() => setLoading(false));
  }, [token, logout]);

  /** Authenticate with email/password and store the returned JWT */
  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: newToken } = res.data.data;
    localStorage.setItem('token', newToken);
    setToken(newToken); // Triggers the useEffect above to fetch user profile
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

/** Hook to consume auth context — throws if used outside AuthProvider */
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
