/**
 * Parser Markdown customizado e leve
 * Suporta: bold, itálico, listas, títulos
 */

/**
 * Escapa caracteres HTML para prevenir XSS
 */
const escapeHtml = (text) => {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }
  return text.replace(/[&<>"']/g, (m) => map[m])
}

/**
 * Processa inline markdown (bold, itálico)
 */
const processInline = (text) => {
  // Bold: **texto** ou __texto__
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  text = text.replace(/__(.+?)__/g, '<strong>$1</strong>')

  // Itálico: *texto* ou _texto_
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>')
  text = text.replace(/_(.+?)_/g, '<em>$1</em>')

  return text
}

/**
 * Converte Markdown para HTML
 * @param {string} markdown - Texto em markdown
 * @returns {string} HTML gerado
 */
export const parseMarkdown = (markdown) => {
  if (!markdown || typeof markdown !== 'string') return ''

  const lines = markdown.split('\n')
  const html = []
  let inList = false
  let inOrderedList = false
  let inParagraph = false
  let paragraphContent = []

  const closeParagraph = () => {
    if (inParagraph) {
      html.push(`<p>${paragraphContent.join('<br>')}</p>`)
      paragraphContent = []
      inParagraph = false
    }
  }

  const closeLists = () => {
    if (inList) {
      html.push('</ul>')
      inList = false
    }
    if (inOrderedList) {
      html.push('</ol>')
      inOrderedList = false
    }
  }

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]

    // Linha vazia
    if (line.trim() === '') {
      closeParagraph()
      closeLists()
      // Preserva linha vazia como espaço vertical explícito
      html.push('<br>')
      continue
    }

    // Títulos: # H1, ## H2, ### H3
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/)
    if (headingMatch) {
      closeParagraph()
      closeLists()
      const level = headingMatch[1].length
      const text = processInline(escapeHtml(headingMatch[2]))
      html.push(`<h${level}>${text}</h${level}>`)
      continue
    }

    // Lista não ordenada: - item ou * item
    const bulletMatch = line.match(/^[-*]\s+(.+)$/)
    if (bulletMatch) {
      closeParagraph()
      if (inOrderedList) {
        html.push('</ol>')
        inOrderedList = false
      }
      if (!inList) {
        html.push('<ul>')
        inList = true
      }
      const text = processInline(escapeHtml(bulletMatch[1]))
      html.push(`<li>${text}</li>`)
      continue
    }

    // Lista ordenada: 1. item
    const orderedMatch = line.match(/^\d+\.\s+(.+)$/)
    if (orderedMatch) {
      closeParagraph()
      if (inList) {
        html.push('</ul>')
        inList = false
      }
      if (!inOrderedList) {
        html.push('<ol>')
        inOrderedList = true
      }
      const text = processInline(escapeHtml(orderedMatch[1]))
      html.push(`<li>${text}</li>`)
      continue
    }

    // Texto normal (Parágrafo)
    closeLists()
    if (!inParagraph) {
      inParagraph = true
    }
    paragraphContent.push(processInline(escapeHtml(line)))
  }

  closeParagraph()
  closeLists()

  return html.join('\n')
}
