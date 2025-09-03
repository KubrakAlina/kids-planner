// client/src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // raw token string (no "Bearer " prefix). We'll add "Bearer " when отправляем.
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  // Bootstrap: при старте приложения проверяем токен (если есть)
  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(API + '/api/me', {
          headers: { Authorization: 'Bearer ' + token }
        });
        if (!res.ok) throw new Error('Invalid token');
        const u = await res.json();
        if (!cancelled) {
          setUser(u);
        }
      } catch (e) {
        // токен невалидный — очищаем
        console.warn('Auth bootstrap failed:', e.message || e);
        localStorage.removeItem('token');
        if (!cancelled) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    bootstrap();
    return () => { cancelled = true; };
  }, [token]);

  // Вход
  const login = async (username, password) => {
    const res = await fetch(API + '/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    // сохраняем токен и user
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  // Регистрация (простая обёртка)
  const registerUser = async (payload) => {
    const res = await fetch(API + '/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Register failed');
    return data.user;
  };

  // Выход
  const logout = async () => {
    try {
      if (token) {
        await fetch(API + '/api/logout', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token }
        }).catch(() => {});
      }
    } finally {
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, registerUser, logout, API, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
