import { Suspense, lazy } from 'react'
import { Routes, Route, Outlet } from 'react-router-dom'

import AppRouter from './components/AppRouter'
import Sidebar from './components/Sidebar'
import ProtectedRoute from './components/auth/ProtectedRoute'
import { ToastProvider } from './components/Toast'
import AuthProvider from './contexts/AuthProvider'
import PlanProvider from './contexts/PlanProvider'
import TradesProvider from './contexts/TradesProvider'

import DiaryPage from './pages/DiaryPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'

const StatsPage = lazy(() => import('./pages/StatsPage'))
const TaxesPage = lazy(() => import('./pages/TaxesPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

function MainLayout() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}

/**
 * Componente raiz da aplicação Diário do Trader
 *
 * Gerencia o roteamento entre páginas e layout global com sidebar.
 * App web com BrowserRouter e autenticação Supabase.
 *
 * @component
 * @returns {JSX.Element} Interface principal do aplicativo
 */
function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <PlanProvider>
          <AppRouter>
          <Suspense fallback={<div className="suspense-fallback">Carregando...</div>}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              <Route element={<ProtectedRoute />}>
                <Route
                  element={
                    <TradesProvider>
                      <MainLayout />
                    </TradesProvider>
                  }
                >
                  <Route path="/" element={<DiaryPage />} />
                  <Route path="/stats" element={<StatsPage />} />
                  <Route path="/taxes" element={<TaxesPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>
            </Routes>
          </Suspense>
          </AppRouter>
        </PlanProvider>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
