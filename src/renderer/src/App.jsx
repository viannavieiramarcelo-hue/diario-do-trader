import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Sidebar from './components/Sidebar'
import { ToastProvider } from './components/Toast'

import DiaryPage from './pages/DiaryPage'
const StatsPage = lazy(() => import('./pages/StatsPage'))
const TaxesPage = lazy(() => import('./pages/TaxesPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

/**
 * Componente raiz da aplicação Diário do Trader
 *
 * Gerencia o roteamento entre páginas e layout global com sidebar.
 *
 * @component
 * @returns {JSX.Element} Interface principal do aplicativo
 */
function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <div className="app-layout">
          <Sidebar />
          <main className="main-content">
            <Suspense
              fallback={
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    color: 'var(--cor-texto-secundario)'
                  }}
                >
                  Carregando...
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<DiaryPage />} />
                <Route path="/stats" element={<StatsPage />} />
                <Route path="/taxes" element={<TaxesPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </BrowserRouter>
    </ToastProvider>
  )
}

export default App
