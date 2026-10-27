import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { api, TOKEN_KEY } from './api';

const USER_KEY = 'qr-stock-user';
const AuthContext = createContext(null);

/** Capability matrix mirrored from the server RBAC; the server remains the source of truth. */
export const can = (user, action) => {
  const role = user?.role;
  const rules = {
    manageMaster: ['ADMIN'],
    delete: ['ADMIN'],
    manageUsers: ['ADMIN'],
    startAudit: ['ADMIN'],
    scan: ['ADMIN', 'TECHNICIAN'],
    changeStatus: ['ADMIN', 'TECHNICIAN'],
    tickets: ['ADMIN', 'TECHNICIAN'],
  };
  return (rules[action] || []).includes(role);
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
    } catch {
      return null;
    }
  });

  const login = useCallback(async (username, password) => {
    const { data } = await api.post('/auth/login', { username, password });
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
