import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import '../../styles/auth.scss';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Проверка на пустые поля
    if (!form.username || !form.password) {
      setError('Введите логин и пароль');
      return;
    }

    try {
      const user = await login(form.username, form.password);

      // Перенаправление по роли
      if (user.role === 'parent') {
        nav('/parent');
      } else if (user.role === 'child') {
        nav('/child');
      } else {
        nav('/');
      }
    } catch (err) {
      setError(err.message || 'Ошибка входа');
    }
  };

  return (
    <div className="auth-container">
      <h2>Вход</h2>
      <form onSubmit={onSubmit} className="auth-form">
        <input
          placeholder="Username"
          value={form.username}
          onChange={e => setForm({ ...form, username: e.target.value })}
        />
        <input
          placeholder="Password"
          type="password"
          value={form.password}
          onChange={e => setForm({ ...form, password: e.target.value })}
        />
        <button type="submit">Войти</button>
        {error && <div className="error">{error}</div>}
        <div className="small">
          Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </div>
      </form>
    </div>
  );
}
