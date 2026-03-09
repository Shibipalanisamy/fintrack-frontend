import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/UI';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import IncomePage from './pages/IncomePage';
import ExpensesPage from './pages/ExpensesPage';
import PortfolioPage from './pages/PortfolioPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import './App.css';

// Register PWA service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {});
  });
}

function Guard({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg)' }}><div className="spin spin-lg" /></div>;
  return user ? children : <Navigate to="/login" replace />;
}

function Public({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/" replace /> : children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Public><AuthPage /></Public>} />
      <Route path="/" element={<Guard><Layout><Dashboard /></Layout></Guard>} />
      <Route path="/income" element={<Guard><Layout><IncomePage /></Layout></Guard>} />
      <Route path="/expenses" element={<Guard><Layout><ExpensesPage /></Layout></Guard>} />
      <Route path="/portfolio" element={<Guard><Layout><PortfolioPage /></Layout></Guard>} />
      <Route path="/reports" element={<Guard><Layout><ReportsPage /></Layout></Guard>} />
      <Route path="/settings" element={<Guard><Layout><SettingsPage /></Layout></Guard>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              style: { background: 'var(--bg3)', color: 'var(--t1)', border: '1px solid var(--border2)', borderRadius: '10px', fontFamily: 'var(--font)', fontSize: '13.5px' },
              success: { iconTheme: { primary: '#00e5a0', secondary: '#0a0f1e' } }
            }}
          />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
