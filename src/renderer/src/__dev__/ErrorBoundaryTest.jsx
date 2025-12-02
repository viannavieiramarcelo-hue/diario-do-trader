import { useState } from 'react'
import PropTypes from 'prop-types'

/**
 * Componente de Teste para Error Boundary
 *
 * Este componente permite testar o ErrorBoundary simulando erros.
 * USAR APENAS EM DESENVOLVIMENTO.
 *
 * @component
 */
function ErrorBoundaryTest({ onClose }) {
  const [errorType, setErrorType] = useState(null)

  // Dispara erro durante a renderização baseado no tipo
  if (errorType === 'sync') {
    throw new Error('🔥 Erro Síncrono de Teste! O ErrorBoundary capturou este erro.')
  }

  if (errorType === 'typeerror') {
    // Força TypeError durante renderização
    const obj = null
    return obj.property // TypeError: Cannot read properties of null
  }

  const handleThrowError = () => {
    setErrorType('sync')
  }

  const handleThrowTypeError = () => {
    setErrorType('typeerror')
  }

  const handleThrowAsyncError = () => {
    // Simula erro assíncrono (não será capturado pelo ErrorBoundary)
    console.log('⏱️ Disparando erro assíncrono em 1 segundo...')
    setTimeout(() => {
      console.error('💥 ERRO ASSÍNCRONO: Este erro NÃO foi capturado pelo ErrorBoundary!')
      throw new Error('Erro assíncrono - não capturado pelo ErrorBoundary')
    }, 1000)
    alert(
      '⏱️ Erro assíncrono agendado!\n\nAbra o Console (F12) para ver o erro em 1 segundo.\n\nError Boundaries NÃO capturam erros assíncronos.'
    )
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        backdropFilter: 'blur(4px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px'
      }}
    >
      <div
        style={{
          maxWidth: '500px',
          width: '100%',
          backgroundColor: '#1d2026',
          border: '1px solid #f59e0b',
          borderRadius: '12px',
          padding: '32px'
        }}
      >
        {/* Cabeçalho */}
        <div style={{ marginBottom: '24px' }}>
          <h2
            style={{
              margin: '0 0 8px 0',
              fontSize: '1.5rem',
              fontWeight: '700',
              color: '#f59e0b'
            }}
          >
            ⚠️ Teste de Error Boundary
          </h2>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#a1a1aa' }}>
            Use os botões abaixo para testar diferentes tipos de erro
          </p>
        </div>

        {/* Botões de Teste */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button
            onClick={handleThrowError}
            style={{
              padding: '12px 16px',
              fontSize: '0.9rem',
              fontWeight: '600',
              color: 'white',
              backgroundColor: '#ef4444',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              textAlign: 'left'
            }}
          >
            🔥 Lançar Erro Síncrono (Será Capturado)
          </button>

          <button
            onClick={handleThrowTypeError}
            style={{
              padding: '12px 16px',
              fontSize: '0.9rem',
              fontWeight: '600',
              color: 'white',
              backgroundColor: '#dc2626',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              textAlign: 'left'
            }}
          >
            💥 TypeError de Acesso (Será Capturado)
          </button>

          <button
            onClick={handleThrowAsyncError}
            style={{
              padding: '12px 16px',
              fontSize: '0.9rem',
              fontWeight: '600',
              color: 'white',
              backgroundColor: '#f97316',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              textAlign: 'left'
            }}
          >
            ⏱️ Lançar Erro Assíncrono (NÃO Capturado)
          </button>
        </div>

        {/* Informação */}
        <div
          style={{
            marginTop: '24px',
            padding: '16px',
            backgroundColor: 'rgba(251, 191, 36, 0.1)',
            border: '1px solid rgba(251, 191, 36, 0.3)',
            borderRadius: '8px'
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '0.85rem',
              color: '#fbbf24',
              lineHeight: '1.5'
            }}
          >
            <strong>Nota:</strong> ErrorBoundary captura apenas erros síncronos durante a
            renderização. Erros em handlers de eventos assíncronos não são capturados.
          </p>
        </div>

        {/* Botão Fechar */}
        <button
          onClick={onClose}
          style={{
            marginTop: '24px',
            width: '100%',
            padding: '12px',
            fontSize: '0.9rem',
            fontWeight: '600',
            color: '#e4e4e7',
            backgroundColor: 'transparent',
            border: '1px solid #3f3f46',
            borderRadius: '8px',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          Fechar
        </button>
      </div>
    </div>
  )
}

ErrorBoundaryTest.propTypes = {
  onClose: PropTypes.func.isRequired
}

export default ErrorBoundaryTest
