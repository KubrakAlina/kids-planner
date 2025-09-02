import React from 'react'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Auth/Login.jsx'
import Register from './pages/Auth/Register.jsx'
import ParentDashboard from './pages/Parent/ParentDashboard.jsx'
import ChildDashboard from './pages/Child/ChildDashboard.jsx'

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) return <div className="container">Загрузка...</div>;

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/parent" element={user.role==='parent' ? <ParentDashboard /> : <Navigate to={user.role==='child'?'/child':'/login'} replace />} />
      <Route path="/child" element={user.role==='child' ? <ChildDashboard /> : <Navigate to={user.role==='parent'?'/parent':'/login'} replace />} />
      <Route path="/" element={<Navigate to={user.role==='parent'?'/parent':'/child'} replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
