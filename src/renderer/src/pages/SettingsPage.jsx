import { useState, lazy, Suspense } from 'react'

// Importação condicional - apenas em desenvolvimento
const ErrorBoundaryTest =
  import.meta.env.MODE === 'development' ? lazy(() => import('../__dev__/ErrorBoundaryTest')) : null
import { useToast } from '../components/Toast'
import { TOAST_DELAY_SHORT, TOAST_DELAY_MEDIUM, TOAST_DELAY_LONG } from '../utils'
import './SettingsPage.css'

function SettingsPage() {
  const [showTest, setShowTest] = useState(false)
  const toast = useToast()

  const handleTestToasts = () => {
    toast.success('✅ Operação concluída com sucesso!')
    setTimeout(() => toast.error('❌ Erro ao processar dados'), TOAST_DELAY_SHORT)
    setTimeout(() => toast.warning('⚠️ Atenção: Verifique as informações'), TOAST_DELAY_MEDIUM)
    setTimeout(() => toast.info('ℹ️ Nova atualização disponível'), TOAST_DELAY_LONG)
  }

  return (
    <div className="page-container">
      <div className="placeholder-content">
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="settings-icon"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v6m0 6v6m-5.5-12.5l4.5 4.5m0 6l-4.5 4.5m12-16l-4.5 4.5m0 6l4.5 4.5" />
        </svg>
        <h2>Configurações</h2>
        <p>Em breve você poderá personalizar as configurações do aplicativo.</p>

        {/* Botões de Teste (apenas em desenvolvimento) */}
        {process.env.NODE_ENV === 'development' && (
          <div className="dev-buttons-container">
            <button
              onClick={() => setShowTest(true)}
              className="btn-test-base btn-test-error"
            >
              ⚠️ Testar Error Boundary
            </button>

            <button
              onClick={handleTestToasts}
              className="btn-test-base btn-test-toast"
            >
              🔔 Testar Toast Notifications
            </button>
          </div>
        )}
      </div>

      {showTest && ErrorBoundaryTest && (
        <Suspense fallback={<div>Carregando...</div>}>
          <ErrorBoundaryTest onClose={() => setShowTest(false)} />
        </Suspense>
      )}
    </div>
  )
}

export default SettingsPage
