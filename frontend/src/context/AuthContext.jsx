import { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('finpulse_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('finpulse_token'));

  const saveSession = (data) => {
    localStorage.setItem('finpulse_token', data.token);
    localStorage.setItem('finpulse_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  const login = async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveSession(data);
    return data.user;
  };

  const register = async (fullName, email, password) => {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    });
    saveSession(data);
    return data.user;
  };

  const refreshUser = async () => {
    if (!localStorage.getItem('finpulse_token')) return;
    const profile = await apiFetch('/users/me');
    localStorage.setItem('finpulse_user', JSON.stringify(profile));
    setUser(profile);
  };

  const logout = () => {
    localStorage.removeItem('finpulse_token');
    localStorage.removeItem('finpulse_user');
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    if (token && !user) {
      refreshUser().catch(() => logout());
    }
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
