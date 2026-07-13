import { useState, useRef, useEffect } from 'react'
import PropTypes from 'prop-types'
import { Send, X, Bot, User, Loader2 } from 'lucide-react'
import { useAtlas } from '../hooks/useAtlas'
import { useAtlasAccess } from '../hooks/useAtlasAccess'
import { getAtlasChatErrorMessage } from '../utils/atlasErrors'
import {
  ATLAS_CHAT_WELCOME,
  loadAtlasChatMessages,
  saveAtlasChatMessages
} from '../utils/atlasChatHistory'
import { parseMarkdown } from '../utils/markdownParser'
import AtlasByokBanner from './AtlasByokBanner'
import './MarkdownContent.css'
import './AtlasChat.css'

export default function AtlasChat({ statsContext }) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState(() => loadAtlasChatMessages())
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const { chat } = useAtlas()
  const { isAtlasConfigured, isCheckingAtlasAccess } = useAtlasAccess()
  const atlasBlocked = !isCheckingAtlasAccess && !isAtlasConfigured

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    saveAtlasChatMessages(messages)
  }, [messages])

  useEffect(() => {
    if (isOpen) {
      scrollToBottom()
    }
  }, [messages, isOpen])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim() || isLoading || atlasBlocked) return

    const userMsg = input.trim()
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }])
    setIsLoading(true)

    try {
      const historyForApi = messages.map((message) => ({
        role: message.role,
        text: message.text
      }))

      const res = await chat({
        message: userMsg,
        history: historyForApi,
        contextData: statsContext
      })

      if (res.success) {
        setMessages((prev) => [...prev, { role: 'model', text: res.data }])
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'model',
            text: getAtlasChatErrorMessage(res.message)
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
      <button
        className={`atlas-chat-fab ${isOpen ? 'hidden' : ''}`}
        onClick={() => setIsOpen(true)}
        title="Falar com ATLAS"
      >
        <Bot size={24} />
      </button>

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
          {atlasBlocked && <AtlasByokBanner compact />}
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.role}`}>
              <div className="msg-avatar">
                {msg.role === 'model' ? <Bot size={16} /> : <User size={16} />}
              </div>
              {msg.role === 'model' ? (
                <div
                  className="msg-bubble markdown-content"
                  dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.text) }}
                />
              ) : (
                <div className="msg-bubble">{msg.text}</div>
              )}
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
            disabled={isLoading || atlasBlocked}
          />
          <button type="submit" disabled={!input.trim() || isLoading || atlasBlocked}>
            <Send size={22} />
          </button>
        </form>
      </div>
    </>
  )
}

AtlasChat.propTypes = {
  statsContext: PropTypes.object
}
