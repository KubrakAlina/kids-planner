import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import '../../styles/auth.scss'

export default function Register() {
  const { registerUser } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ username: '', password: '', role: 'parent', parentUsername: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await registerUser(form);
      setSuccess('Готово! Теперь можно войти.');
      setForm({ username: '', password: '', role: 'parent', parentUsername: '' });
    } catch (e) {
      setError(e.message || 'Ошибка регистрации');
    }
  };

  return (
    <div className="auth-container">
      <h2>Регистрация</h2>
      <form onSubmit={onSubmit} className="auth-form">
        <input placeholder="Username" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
        <input placeholder="Password" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
        <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
          <option value="parent">Parent</option>
          <option value="child">Child</option>
        </select>
        {form.role === 'child' && (
          <input placeholder="Parent username" value={form.parentUsername} onChange={e => setForm({ ...form, parentUsername: e.target.value })} />
        )}
        <button type="submit">Создать</button>
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
      </form>
    </div>
  )
}
