import { useState } from 'react'
import PropTypes from 'prop-types'

/**
 * Componente de Teste para Error Boundary
 *
 * Este componente permite testar o ErrorBoundary simulando erros.
 * USAR APENAS EM DESENVOLVIMENTO/TESTES.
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
        setTimeout(() => {
            throw new Error('Erro assíncrono - não capturado pelo ErrorBoundary')
        }, 1000)
        alert(
            '⏱️ Erro assíncrono agendado!\n\nAbra o Console (F12) para ver o erro em 1 segundo.\n\nError Boundaries NÃO capturam erros assíncronos.'
        )
    }

    return (
        <div className="error-boundary-test-overlay">
            <div className="error-boundary-test-modal">
                {/* Cabeçalho */}
                <div className="error-boundary-test-header">
                    <h2>⚠️ Teste de Error Boundary</h2>
                    <p>Use os botões abaixo para testar diferentes tipos de erro</p>
                </div>

                {/* Botões de Teste */}
                <div className="error-boundary-test-buttons">
                    <button onClick={handleThrowError} className="test-btn test-btn-sync">
                        🔥 Lançar Erro Síncrono (Será Capturado)
                    </button>

                    <button onClick={handleThrowTypeError} className="test-btn test-btn-type">
                        💥 TypeError de Acesso (Será Capturado)
                    </button>

                    <button onClick={handleThrowAsyncError} className="test-btn test-btn-async">
                        ⏱️ Lançar Erro Assíncrono (NÃO Capturado)
                    </button>
                </div>

                {/* Informação */}
                <div className="error-boundary-test-info">
                    <p>
                        <strong>Nota:</strong> ErrorBoundary captura apenas erros síncronos durante a
                        renderização. Erros em handlers de eventos assíncronos não são capturados.
                    </p>
                </div>

                {/* Botão Fechar */}
                <button onClick={onClose} className="test-btn-close">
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
