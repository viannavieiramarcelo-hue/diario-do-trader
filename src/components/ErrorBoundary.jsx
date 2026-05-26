import React from 'react'
import PropTypes from 'prop-types'
import { captureError } from '../lib/monitoring'
import { logger } from '../utils'

/**
 * Error Boundary Component
 *
 * Captura erros JavaScript em qualquer lugar da árvore de componentes filhos,
 * registra esses erros e exibe uma UI de fallback em vez de quebrar toda a aplicação.
 *
 * @component
 * @example
 * <ErrorBoundary>
 *   <App />
 * </ErrorBoundary>
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    }
  }

  /**
   * Atualiza o estado quando um erro é capturado
   * @param {Error} error - O erro que foi lançado
   * @returns {Object} Novo estado do componente
   */
  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  /**
   * Captura informações detalhadas sobre o erro
   * @param {Error} error - O erro que foi lançado
   * @param {Object} errorInfo - Informações sobre onde o erro ocorreu
   */
  componentDidCatch(error, errorInfo) {
    // Log do erro para serviço de relatório de erros
    logger.error('ErrorBoundary capturou um erro:', { error, errorInfo })

    this.setState({
      error,
      errorInfo
    })

    captureError(error, {
      extra: { source: 'ErrorBoundary' },
      contexts: {
        react: {
          componentStack: errorInfo?.componentStack
        }
      }
    })
  }

  /**
   * Reseta o estado do erro e tenta renderizar novamente
   */
  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--cor-fundo)',
            padding: '24px'
          }}
        >
          <div
            style={{
              maxWidth: '600px',
              width: '100%',
              backgroundColor: 'var(--cor-fundo-modal)',
              border: '1px solid var(--cor-borda-light)',
              borderRadius: '16px',
              padding: '48px 32px',
              textAlign: 'center'
            }}
          >
            {/* Ícone de Erro */}
            <div
              style={{
                width: '80px',
                height: '80px',
                margin: '0 auto 24px',
                borderRadius: '50%',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--cor-danger)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>

            {/* Título */}
            <h1
              style={{
                fontSize: '1.75rem',
                fontWeight: '700',
                color: 'var(--cor-texto-white)',
                marginBottom: '12px',
                letterSpacing: '-0.025em'
              }}
            >
              Ops! Algo deu errado
            </h1>

            {/* Descrição */}
            <p
              style={{
                fontSize: '1rem',
                color: 'var(--cor-texto-zinc)',
                marginBottom: '32px',
                lineHeight: '1.6'
              }}
            >
              Ocorreu um erro inesperado na aplicação. Não se preocupe, seus dados estão seguros.
            </p>

            {/* Detalhes do Erro (apenas em desenvolvimento) */}
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details
                style={{
                  marginBottom: '32px',
                  textAlign: 'left',
                  backgroundColor: 'var(--cor-fundo-claro)',
                  border: '1px solid var(--cor-borda-light)',
                  borderRadius: '8px',
                  padding: '16px'
                }}
              >
                <summary
                  style={{
                    cursor: 'pointer',
                    fontWeight: '600',
                    color: 'var(--cor-texto-white)',
                    marginBottom: '12px'
                  }}
                >
                  Detalhes Técnicos (Dev Mode)
                </summary>
                <div
                  style={{
                    fontSize: '0.85rem',
                    color: 'var(--cor-texto-zinc)',
                    fontFamily: 'monospace',
                    overflowX: 'auto'
                  }}
                >
                  <p style={{ marginBottom: '8px', color: 'var(--cor-danger)' }}>
                    <strong>Erro:</strong> {this.state.error.toString()}
                  </p>
                  {this.state.errorInfo && (
                    <pre
                      style={{
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        fontSize: '0.75rem',
                        lineHeight: '1.4'
                      }}
                    >
                      {this.state.errorInfo.componentStack}
                    </pre>
                  )}
                </div>
              </details>
            )}

            {/* Ações */}
            <div
              style={{
                display: 'flex',
                gap: '12px',
                justifyContent: 'center',
                flexWrap: 'wrap'
              }}
            >
              <button
                onClick={this.handleReset}
                style={{
                  padding: '12px 24px',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  color: 'white',
                  backgroundColor: 'var(--cor-primaria)',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                }}
                onMouseOver={(e) => {
                  e.target.style.backgroundColor = 'var(--cor-primaria-hover)'
                  e.target.style.transform = 'translateY(-1px)'
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = 'var(--cor-primaria)'
                  e.target.style.transform = 'translateY(0)'
                }}
              >
                Tentar Novamente
              </button>

              <button
                onClick={() => window.location.reload()}
                style={{
                  padding: '12px 24px',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  color: 'var(--cor-texto-white)',
                  backgroundColor: 'transparent',
                  border: '1px solid var(--cor-borda-light)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  e.target.style.backgroundColor = 'var(--cor-borda)'
                  e.target.style.borderColor = 'var(--cor-texto-muted)'
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = 'transparent'
                  e.target.style.borderColor = 'var(--cor-borda-light)'
                }}
              >
                Recarregar Página
              </button>
            </div>

            {/* Nota de Apoio */}
            <p
              style={{
                marginTop: '32px',
                fontSize: '0.85rem',
                color: 'var(--cor-texto-suave)'
              }}
            >
              Se o problema persistir, entre em contato com o suporte.
            </p>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

ErrorBoundary.propTypes = {
  children: PropTypes.node.isRequired
}

export default ErrorBoundary
