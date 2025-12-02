import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import DiaryPage from './pages/DiaryPage'
import StatsPage from './pages/StatsPage'
import TaxesPage from './pages/TaxesPage'
import SettingsPage from './pages/SettingsPage'
import { ToastProvider } from './components/Toast'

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
            <Routes>
              <Route path="/" element={<DiaryPage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/taxes" element={<TaxesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </ToastProvider>
  )
}

export default App
