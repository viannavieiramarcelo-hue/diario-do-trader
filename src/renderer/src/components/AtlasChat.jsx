import { useState, useRef, useEffect } from 'react'
import PropTypes from 'prop-types'
import { MessageSquare, Send, X, Bot, User, Loader2 } from 'lucide-react'
import { api } from '../services/apiClient'
import './AtlasChat.css'

export default function AtlasChat({ statsContext }) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: 'Olá. Sou o ATLAS, seu mentor de Price Action. Como posso ajudar com sua disciplina ou análise hoje?'
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    if (isOpen) {
      scrollToBottom()
    }
  }, [messages, isOpen])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMsg = input.trim()
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }])
    setIsLoading(true)

    try {
      // O histórico enviado para a API não deve incluir a última mensagem que acabamos de adicionar,
      // pois a API espera 'history' e a 'message' separadamente.
      const historyForApi = messages.map((m) => ({ role: m.role, text: m.text }))

      // Limpar o payload de contexto para evitar limite de tokens
      const contextData = { ...statsContext }
      delete contextData.equityCurve
      delete contextData.equityCurveR
      delete contextData.streaks
      delete contextData.calculateRMultipleForTrade

      const res = await api.atlas.chat({
        message: userMsg,
        history: historyForApi,
        contextData
      })

      if (res.success) {
        setMessages((prev) => [...prev, { role: 'model', text: res.data }])
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'model',
            text: 'Desculpe, tive um problema de conexão com meus servidores (Quota excedida ou falha na rede).'
          }
        ])
      }
    } catch (error) {
      console.error(error)
      setMessages((prev) => [...prev, { role: 'model', text: 'Erro ao processar sua requisição.' }])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {/* Floating Button */}
      <button
        className={`atlas-chat-fab ${isOpen ? 'hidden' : ''}`}
        onClick={() => setIsOpen(true)}
        title="Falar com ATLAS"
      >
        <Bot size={24} />
      </button>

      {/* Chat Window */}
      <div className={`atlas-chat-window ${isOpen ? 'open' : ''}`}>
        <div className="chat-header">
          <div className="chat-title">
            <Bot size={20} className="atlas-icon-small" />
            <span>ATLAS Copilot</span>
          </div>
          <button className="close-btn" onClick={() => setIsOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.role}`}>
              <div className="msg-avatar">
                {msg.role === 'model' ? <Bot size={16} /> : <User size={16} />}
              </div>
              <div className="msg-bubble">{msg.text}</div>
            </div>
          ))}
          {isLoading && (
            <div className="chat-message model">
              <div className="msg-avatar">
                <Bot size={16} />
              </div>
              <div className="msg-bubble loading">
                <Loader2 size={16} className="spinner" /> Pensando...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form className="chat-input-area" onSubmit={handleSend}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Faça uma pergunta tática..."
            disabled={isLoading}
          />
          <button type="submit" disabled={!input.trim() || isLoading}>
            <Send size={18} />
          </button>
        </form>
      </div>
    </>
  )
}

AtlasChat.propTypes = {
  statsContext: PropTypes.object
}
