import { useRef } from 'react'
import PropTypes from 'prop-types'
import './MarkdownTextarea.css'

const MarkdownTextarea = ({ name, value, onChange, placeholder, rows = 5 }) => {
  const textareaRef = useRef(null)

  /**
   * Insere formatação markdown no cursor
   */
  const insertMarkdown = (before, after = '', placeholder = 'texto') => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = value.substring(start, end)
    const textToInsert = selectedText || placeholder

    const newText = value.substring(0, start) + before + textToInsert + after + value.substring(end)

    onChange({ target: { name, value: newText } })

    setTimeout(() => {
      textarea.focus()
      const newCursorPos = start + before.length + textToInsert.length + after.length
      textarea.setSelectionRange(newCursorPos, newCursorPos)
    }, 0)
  }

  /**
   * Insere item de lista
   */
  const insertListItem = (prefix) => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const isLineStart = start === lineStart

    if (isLineStart) {
      const newText = value.substring(0, start) + prefix + ' ' + value.substring(start)
      onChange({ target: { name, value: newText } })
      setTimeout(() => {
        textarea.focus()
        textarea.setSelectionRange(start + prefix.length + 1, start + prefix.length + 1)
      }, 0)
    } else {
      const newText = value.substring(0, start) + '\n' + prefix + ' ' + value.substring(start)
      onChange({ target: { name, value: newText } })
      setTimeout(() => {
        textarea.focus()
        const newPos = start + prefix.length + 2
        textarea.setSelectionRange(newPos, newPos)
      }, 0)
    }
  }

  /**
   * Atalhos de teclado e auto-complete de listas
   */
  const handleKeyDown = (e) => {
    // Enter - Auto-complete de listas
    if (e.key === 'Enter' && !e.shiftKey) {
      const textarea = textareaRef.current
      if (!textarea) return

      const cursorPos = textarea.selectionStart
      const lines = value.split('\n')
      const currentLineIndex = value.substring(0, cursorPos).split('\n').length - 1
      const currentLine = lines[currentLineIndex]

      // Detectar bullet list: - item ou * item
      const bulletMatch = currentLine.match(/^(\s*)([-*])\s(.*)$/)
      if (bulletMatch) {
        const [, indent, bullet, content] = bulletMatch

        if (content.trim() === '') {
          e.preventDefault()
          const lineStart = value.lastIndexOf('\n', cursorPos - 1) + 1
          const newText = value.substring(0, lineStart) + '\n' + value.substring(cursorPos)
          onChange({ target: { name, value: newText } })
          setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(lineStart + 1, lineStart + 1)
          }, 0)
          return
        }

        e.preventDefault()
        const newText =
          value.substring(0, cursorPos) + '\n' + indent + bullet + ' ' + value.substring(cursorPos)
        onChange({ target: { name, value: newText } })
        setTimeout(() => {
          const newPos = cursorPos + indent.length + 3
          textarea.focus()
          textarea.setSelectionRange(newPos, newPos)
        }, 0)
        return
      }

      // Detectar numbered list: 1. item
      const numberedMatch = currentLine.match(/^(\s*)(\d+)\.\s(.*)$/)
      if (numberedMatch) {
        const [, indent, num, content] = numberedMatch

        if (content.trim() === '') {
          e.preventDefault()
          const lineStart = value.lastIndexOf('\n', cursorPos - 1) + 1
          const newText = value.substring(0, lineStart) + '\n' + value.substring(cursorPos)
          onChange({ target: { name, value: newText } })
          setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(lineStart + 1, lineStart + 1)
          }, 0)
          return
        }

        e.preventDefault()
        const nextNum = parseInt(num) + 1
        const newText =
          value.substring(0, cursorPos) +
          '\n' +
          indent +
          nextNum +
          '. ' +
          value.substring(cursorPos)
        onChange({ target: { name, value: newText } })
        setTimeout(() => {
          const newPos = cursorPos + indent.length + nextNum.toString().length + 3
          textarea.focus()
          textarea.setSelectionRange(newPos, newPos)
        }, 0)
        return
      }
    }

    // Ctrl+B - Bold
    if (e.ctrlKey && e.key === 'b') {
      e.preventDefault()
      insertMarkdown('**', '**')
    }

    // Ctrl+I - Itálico
    if (e.ctrlKey && e.key === 'i') {
      e.preventDefault()
      insertMarkdown('*', '*')
    }

    // Ctrl+Shift+8 - Bullet list
    if (e.ctrlKey && e.shiftKey && e.key === '8') {
      e.preventDefault()
      insertListItem('-')
    }

    // Ctrl+Shift+7 - Numbered list
    if (e.ctrlKey && e.shiftKey && e.key === '7') {
      e.preventDefault()
      insertListItem('1.')
    }
  }

  return (
    <div className="markdown-textarea-container">
      {/* Toolbar */}
      <div className="markdown-toolbar">
        <button
          type="button"
          className="toolbar-btn"
          onClick={() => insertMarkdown('**', '**')}
          title="Negrito (Ctrl+B)"
        >
          <strong>B</strong>
        </button>

        <button
          type="button"
          className="toolbar-btn"
          onClick={() => insertMarkdown('*', '*')}
          title="Itálico (Ctrl+I)"
        >
          <em>I</em>
        </button>

        <div className="toolbar-divider" />

        <button
          type="button"
          className="toolbar-btn"
          onClick={() => insertListItem('-')}
          title="Lista (Ctrl+Shift+8)"
        >
          •
        </button>

        <button
          type="button"
          className="toolbar-btn"
          onClick={() => insertListItem('1.')}
          title="Lista Numerada (Ctrl+Shift+7)"
        >
          1.
        </button>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        name={name}
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={rows}
        className="markdown-textarea"
      />
    </div>
  )
}

MarkdownTextarea.propTypes = {
  name: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  rows: PropTypes.number
}

export default MarkdownTextarea
