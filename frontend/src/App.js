// src/App.js
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Spinner } from './components/ui';

import Login            from './pages/auth/Login';
import Dashboard        from './pages/dashboard/Dashboard';
import Customers        from './pages/customers/Customers';
import Meters, { Readings } from './pages/meters/Meters';
import Bills, { BillDetail } from './pages/bills/Bills';
import Reports          from './pages/reports/Reports';
import { Users, Tariffs } from './pages/users/Users';
import './index.css';

function Guard({ children, admin }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-page"><div className="spinner" style={{width:40,height:40}} /></div>;
  if (!user)   return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login"   element={user ? <Navigate to="/dashboard" /> : <Login />} />
      <Route path="/"        element={<Navigate to="/dashboard" replace />} />

      <Route path="/dashboard" element={<Guard><Dashboard /></Guard>} />
      <Route path="/customers" element={<Guard><Customers /></Guard>} />
      <Route path="/meters"    element={<Guard><Meters /></Guard>} />
      <Route path="/readings"  element={<Guard><Readings /></Guard>} />
      <Route path="/bills"     element={<Guard><Bills /></Guard>} />
      <Route path="/bills/:id" element={<Guard><BillDetail /></Guard>} />
      <Route path="/reports"   element={<Guard><Reports /></Guard>} />
      <Route path="/users"     element={<Guard admin><Users /></Guard>} />
      <Route path="/tariffs"   element={<Guard admin><Tariffs /></Guard>} />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
