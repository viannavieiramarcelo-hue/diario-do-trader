import { Suspense, lazy } from 'react'
import { Routes, Route, Outlet } from 'react-router-dom'

import AppRouter from './components/AppRouter'
import Sidebar from './components/Sidebar'
import ProtectedRoute from './components/auth/ProtectedRoute'
import SubscriptionGate from './components/auth/SubscriptionGate'
import { ToastProvider } from './components/Toast'
import AuthProvider from './contexts/AuthProvider'
import SubscriptionProvider from './contexts/SubscriptionProvider'
import TradesProvider from './contexts/TradesProvider'

const DiaryPage = lazy(() => import('./pages/DiaryPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const SignupPage = lazy(() => import('./pages/SignupPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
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
        <SubscriptionProvider>
          <AppRouter>
            <Suspense fallback={<div className="suspense-fallback">Carregando...</div>}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route element={<SubscriptionGate />}>
                    <Route element={<MainLayout />}>
                      <Route path="/settings" element={<SettingsPage />} />
                      <Route
                        element={
                          <TradesProvider>
                            <Outlet />
                          </TradesProvider>
                        }
                      >
                        <Route path="/" element={<DiaryPage />} />
                        <Route path="/stats" element={<StatsPage />} />
                        <Route path="/taxes" element={<TaxesPage />} />
                      </Route>
                    </Route>
                  </Route>
                </Route>
              </Routes>
            </Suspense>
          </AppRouter>
        </SubscriptionProvider>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
