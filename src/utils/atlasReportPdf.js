/**
 * Exportação da revisão ATLAS em PDF via diálogo de impressão do navegador.
 * Gera um documento leve (fundo claro, tipografia de impressão) em nova janela
 * e dispara `print()` — o usuário escolhe "Salvar como PDF". Sem dependências.
 */

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function listItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return '<li class="empty">—</li>'
  }
  return items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')
}

function ratingTone(rating) {
  if (rating >= 7) return 'good'
  if (rating >= 5) return 'warn'
  return 'bad'
}

/**
 * @param {object} report - Relatório ATLAS (title, rating, executive_summary, ...)
 * @param {{ generatedAt?: string, windowLabel?: string, totalTrades?: number }} [meta]
 * @returns {string} HTML completo do documento
 */
export function buildAtlasReportHtml(report, meta = {}) {
  const generatedAt = meta.generatedAt ? new Date(meta.generatedAt) : new Date()
  const dateLine = generatedAt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

  const metaParts = [dateLine]
  if (meta.windowLabel) metaParts.push(meta.windowLabel)
  if (Number.isFinite(meta.totalTrades)) {
    metaParts.push(`${meta.totalTrades} trade${meta.totalTrades === 1 ? '' : 's'} analisados`)
  }

  const tone = ratingTone(report.rating)

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Revisão ATLAS — ${escapeHtml(report.title || 'Diário do Trader')}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 32px 40px;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    font-size: 13px;
    line-height: 1.55;
    color: #1f2430;
    background: #fff;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 16px;
    margin-bottom: 20px;
    border-bottom: 2px solid #4338ca;
  }
  .brand { display: flex; flex-direction: column; gap: 2px; }
  .brand strong { font-size: 18px; letter-spacing: -0.02em; color: #312e81; }
  .brand span { font-size: 11px; color: #6b7280; }
  .score {
    display: flex;
    align-items: baseline;
    gap: 2px;
    padding: 10px 16px;
    border-radius: 10px;
    font-weight: 700;
  }
  .score .value { font-size: 26px; }
  .score .max { font-size: 12px; opacity: 0.7; }
  .score.good { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
  .score.warn { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
  .score.bad { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
  h1 { margin: 0 0 4px; font-size: 20px; letter-spacing: -0.02em; }
  .meta { margin: 0 0 20px; font-size: 11px; color: #6b7280; }
  .summary {
    padding: 14px 16px;
    margin-bottom: 18px;
    border-radius: 10px;
    background: #eef2ff;
    border: 1px solid #c7d2fe;
    font-size: 13.5px;
  }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; }
  section {
    padding: 14px 16px;
    border-radius: 10px;
    border: 1px solid #e5e7eb;
    background: #fafafa;
    break-inside: avoid;
  }
  section + section { margin-top: 14px; }
  h2 {
    margin: 0 0 10px;
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .strengths h2 { color: #047857; }
  .weaknesses h2 { color: #b91c1c; }
  .psych h2 { color: #b45309; }
  .actions h2 { color: #4338ca; }
  ul, ol { margin: 0; padding-left: 18px; }
  li { margin-bottom: 6px; }
  li.empty { list-style: none; margin-left: -18px; color: #9ca3af; }
  p { margin: 0; }
  footer {
    margin-top: 24px;
    padding-top: 12px;
    border-top: 1px solid #e5e7eb;
    font-size: 10px;
    color: #9ca3af;
    text-align: center;
  }
  @page { margin: 14mm; }
  @media print {
    body { padding: 0; }
  }
</style>
</head>
<body>
  <header>
    <div class="brand">
      <strong>Revisão ATLAS</strong>
      <span>Diário do Trader — inteligência sobre sua performance</span>
    </div>
    <div class="score ${tone}">
      <span class="value">${escapeHtml(report.rating)}</span>
      <span class="max">/10</span>
    </div>
  </header>

  <h1>${escapeHtml(report.title)}</h1>
  <p class="meta">${escapeHtml(metaParts.join(' · '))}</p>

  <div class="summary">${escapeHtml(report.executive_summary)}</div>

  <div class="grid">
    <section class="strengths">
      <h2>Onde você foi bem</h2>
      <ul>${listItems(report.strengths)}</ul>
    </section>
    <section class="weaknesses">
      <h2>Onde vacilou</h2>
      <ul>${listItems(report.weaknesses)}</ul>
    </section>
  </div>

  <section class="psych">
    <h2>Feedback psicológico</h2>
    <p>${escapeHtml(report.psychological_feedback)}</p>
  </section>

  <section class="actions">
    <h2>Plano de ação tático</h2>
    <ol>${listItems(report.action_plan)}</ol>
  </section>

  <footer>Gerado pelo ATLAS · Diário do Trader</footer>
</body>
</html>`
}

function openPrintWindow(html) {
  const win = window.open('', '_blank', 'width=840,height=1000')
  if (!win) return false

  win.document.write(html)
  win.document.close()

  const triggerPrint = () => {
    win.focus()
    win.print()
  }

  if (win.document.readyState === 'complete') {
    setTimeout(triggerPrint, 150)
  } else {
    win.addEventListener('load', () => setTimeout(triggerPrint, 150))
  }

  return true
}

/**
 * Abre a janela de impressão com a revisão formatada.
 * @returns {boolean} false se o navegador bloqueou o pop-up
 */
export function printAtlasReport(report, meta = {}) {
  if (!report || typeof report !== 'object') return false
  return openPrintWindow(buildAtlasReportHtml(report, meta))
}

/**
 * HTML de impressão para revisão ATLAS de um trade.
 * @param {object} review - mentor_feedback, coerencia, regra_acionavel, processo_nota
 * @param {{
 *   generatedAt?: string,
 *   ativo?: string,
 *   direcao?: string,
 *   setup?: string,
 *   liquidoLabel?: string,
 *   rMultipleLabel?: string
 * }} [meta]
 */
export function buildAtlasTradeReviewHtml(review, meta = {}) {
  if (!review || typeof review !== 'object') return ''

  const generatedAt = meta.generatedAt ? new Date(meta.generatedAt) : new Date()
  const dateLine = Number.isNaN(generatedAt.getTime())
    ? ''
    : generatedAt.toLocaleString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })

  const metaParts = [dateLine, meta.ativo, meta.direcao, meta.setup, meta.liquidoLabel, meta.rMultipleLabel].filter(
    Boolean
  )

  const note = Number(review.processo_nota)
  const hasNote = Number.isFinite(note)
  const tone = hasNote ? ratingTone(note) : 'warn'
  const scoreHtml = hasNote
    ? `<div class="score ${tone}"><span class="value">${escapeHtml(Math.round(note))}</span><span class="max">/10 processo</span></div>`
    : ''

  const feedback = String(review.mentor_feedback || '').trim()
  const coherence = String(review.coerencia || '').trim()
  const rule = String(review.regra_acionavel || '').trim()
  const para = (text) =>
    text ? `<p>${escapeHtml(text)}</p>` : '<p class="empty">—</p>'

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Revisão ATLAS — Trade ${escapeHtml(meta.ativo || '')}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 32px 40px;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    font-size: 13px;
    line-height: 1.55;
    color: #1f2430;
    background: #fff;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 16px;
    margin-bottom: 20px;
    border-bottom: 2px solid #4338ca;
  }
  .brand { display: flex; flex-direction: column; gap: 2px; }
  .brand strong { font-size: 18px; letter-spacing: -0.02em; color: #312e81; }
  .brand span { font-size: 11px; color: #6b7280; }
  .score {
    display: flex;
    align-items: baseline;
    gap: 2px;
    padding: 10px 16px;
    border-radius: 10px;
    font-weight: 700;
  }
  .score .value { font-size: 26px; }
  .score .max { font-size: 12px; opacity: 0.7; }
  .score.good { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
  .score.warn { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
  .score.bad { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
  h1 { margin: 0 0 4px; font-size: 20px; letter-spacing: -0.02em; }
  .meta { margin: 0 0 20px; font-size: 11px; color: #6b7280; }
  section {
    padding: 14px 16px;
    margin-bottom: 14px;
    border-radius: 10px;
    border: 1px solid #e5e7eb;
    background: #fafafa;
    break-inside: avoid;
  }
  .feedback { background: #eef2ff; border-color: #c7d2fe; }
  .coherence { border-color: #fde68a; background: #fffbeb; }
  .rule { border-color: #a7f3d0; background: #ecfdf5; }
  h2 {
    margin: 0 0 10px;
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #4b5563;
  }
  .feedback h2 { color: #4338ca; }
  .coherence h2 { color: #b45309; }
  .rule h2 { color: #047857; }
  p { margin: 0; white-space: pre-wrap; }
  .empty { color: #9ca3af; }
  footer {
    margin-top: 24px;
    padding-top: 12px;
    border-top: 1px solid #e5e7eb;
    font-size: 10px;
    color: #9ca3af;
    text-align: center;
  }
  @page { margin: 14mm; }
  @media print {
    body { padding: 0; }
  }
</style>
</head>
<body>
  <header>
    <div class="brand">
      <strong>Mentor ATLAS</strong>
      <span>Diário do Trader — revisão do processo no trade</span>
    </div>
    ${scoreHtml}
  </header>

  <h1>Revisão do trade</h1>
  <p class="meta">${escapeHtml(metaParts.join(' · '))}</p>

  <section class="feedback">
    <h2>Feedback do mentor</h2>
    ${para(feedback)}
  </section>

  <section class="coherence">
    <h2>Checagem de coerência</h2>
    ${para(coherence)}
  </section>

  <section class="rule">
    <h2>Regra acionável</h2>
    ${para(rule)}
  </section>

  <footer>Gerado pelo ATLAS · Diário do Trader</footer>
</body>
</html>`
}

/**
 * @returns {boolean} false se o navegador bloqueou o pop-up
 */
export function printAtlasTradeReview(review, meta = {}) {
  if (!review || typeof review !== 'object') return false
  const html = buildAtlasTradeReviewHtml(review, meta)
  if (!html) return false
  return openPrintWindow(html)
}
