import { getPreference } from './database/userPreferences.js'
import logger from './logger.js'

let aiInstance = null
let currentApiKey = null
/** Evita import estático: o app abre mesmo com node_modules incompleto; ATLAS carrega o SDK sob demanda. */
let GoogleGenAIClass = null

async function loadGoogleGenAI() {
  if (GoogleGenAIClass) return GoogleGenAIClass
  try {
    const mod = await import('@google/genai')
    const Ctor = mod.GoogleGenAI
    if (!Ctor) {
      throw new Error('Export GoogleGenAI não encontrado em @google/genai.')
    }
    GoogleGenAIClass = Ctor
    return GoogleGenAIClass
  } catch (err) {
    const msg = err?.message || String(err)
    const missing =
      err?.code === 'MODULE_NOT_FOUND' ||
      err?.code === 'ERR_MODULE_NOT_FOUND' ||
      /Cannot find module/.test(msg)
    if (missing) {
      throw new Error(
        'O pacote @google/genai não está instalado. Feche o Diário do Trader (e o Cursor, se a pasta estiver aberta) e rode npm install na pasta do projeto.'
      )
    }
    throw err
  }
}

/**
 * Inicializa e recupera a instância do SDK do Gemini
 * baseada na API Key salva nas preferências.
 */
async function getAI() {
  const apiKey = await getPreference('gemini_api_key')
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('API Key do Gemini não configurada nas configurações.')
  }

  const GoogleGenAI = await loadGoogleGenAI()

  // Se a chave mudou ou ainda não instanciamos
  if (!aiInstance || currentApiKey !== apiKey) {
    aiInstance = new GoogleGenAI({ apiKey })
    currentApiKey = apiKey
  }

  return aiInstance
}

/**
 * Analisa a narrativa bruta do trade e retorna um JSON
 * validado usando o responseSchema do Gemini.
 *
 * @param {string} narrativa_bruta O texto livre digitado pelo trader
 * @returns {Promise<Object>} JSON parseado com os campos extraídos
 */
export async function analyzeTradeNarrative(narrativa_bruta) {
  try {
    const ai = await getAI()

    // Schema rigoroso para garantir que o Gemini retorne exatamente os campos
    // que precisamos para preencher o formulário
    const responseSchema = {
      type: 'OBJECT',
      properties: {
        atlas_analysis: { type: 'STRING' },
        modelo_al_brooks: { type: 'STRING' },
        contexto_mercado: {
          type: 'STRING',
          enum: ['Tendência Alta', 'Tendência Baixa', 'Lateral', 'Abertura']
        },
        estado_emocional: {
          type: 'STRING',
          enum: ['Calmo', 'Ansioso', 'Eufórico', 'Medo', 'Tilt']
        },
        nota_execucao: { type: 'NUMBER' },
        seguiu_plano: { type: 'BOOLEAN' },
        setup: { type: 'STRING' },
        direcao: {
          type: 'STRING',
          enum: ['Compra', 'Venda']
        },
        contexto_texto: { type: 'STRING' },
        execucao_texto: { type: 'STRING' },
        aprendizado_texto: { type: 'STRING' }
      },
      required: [
        'atlas_analysis',
        'modelo_al_brooks',
        'contexto_mercado',
        'estado_emocional',
        'nota_execucao',
        'seguiu_plano'
      ]
    }

    const prompt = `Você é o ATLAS, um mentor sênior de Price Action focado na metodologia Al Brooks e em psicologia de trading.
Analise a seguinte narrativa de um trader sobre uma operação que acabou de fazer.
Sua missão é extrair e deduzir os dados estruturados exigidos no JSON de saída a partir do texto.

REGRAS PARA EXTRAÇÃO:
- "atlas_analysis": Um parágrafo curto (max 4-5 linhas) dando um feedback direto, técnico e comportamental sobre a execução. Sem rodeios.
- "modelo_al_brooks": A classificação principal do trade na visão Brooks (ex: H2 na MME, MTR, FBO, Climactic Reversal, Breakout pullback, etc).
- "contexto_mercado": Deduzir o contexto (Tendência Alta, Tendência Baixa, Lateral, Abertura).
- "estado_emocional": Deduzir o estado emocional do trader, estritamente de acordo com as opções permitidas.
- "nota_execucao": Avaliar a execução de 1 a 5 baseado no que o trader escreveu (1=Péssima/Violação grave, 5=Perfeita/Plano seguido à risca).
- "seguiu_plano": Deduzir se o trader seguiu o plano ou se cometeu um erro de disciplina (retorne estritamente o valor booleano true ou false).
- "setup": Se mencionado, o nome do gatilho ou setup operado.
- "direcao": Deduzir se foi Compra ou Venda.
- "contexto_texto": Com base na narrativa, resuma a leitura do contexto (1 a 2 frases).
- "execucao_texto": Com base na narrativa, resuma como foi a execução técnica da entrada/saída (1 a 2 frases).
- "aprendizado_texto": Com base na narrativa, deduza a lição principal ou erro a ser evitado (1 a 2 frases).

Narrativa do Trader:
"${narrativa_bruta}"`

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
        temperature: 0.2 // Baixa temperatura para ser consistente nas classificações
      }
    })

    const resultText = response.text
    logger.info(`ATLAS raw response: ${resultText}`)
    return JSON.parse(resultText)
  } catch (error) {
    logger.error('Erro na análise ATLAS:', error)
    throw error
  }
}

/**
 * Gera um relatório semanal de desempenho.
 *
 * @param {Object} statsPayload - Estatísticas agregadas da semana
 * @returns {Promise<Object>} Relatório estruturado
 */
export async function generateWeeklyReport(statsPayload) {
  try {
    const ai = await getAI()

    const responseSchema = {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        executive_summary: { type: 'STRING' },
        strengths: { type: 'ARRAY', items: { type: 'STRING' } },
        weaknesses: { type: 'ARRAY', items: { type: 'STRING' } },
        psychological_feedback: { type: 'STRING' },
        action_plan: { type: 'ARRAY', items: { type: 'STRING' } },
        rating: { type: 'NUMBER' }
      },
      required: [
        'title',
        'executive_summary',
        'strengths',
        'weaknesses',
        'psychological_feedback',
        'action_plan',
        'rating'
      ]
    }

    const prompt = `Você é o ATLAS, um mentor sênior de Price Action focado na metodologia Al Brooks e em psicologia de trading.
Sua missão é gerar um relatório de revisão de desempenho para o trader com base nos dados estatísticos e comportamentais agregados.

Dados da Sessão/Semana:
${JSON.stringify(statsPayload, null, 2)}

Sua análise deve ser direta, fria e profissional. Aponte onde ele foi bem, onde vacilou no risco ou na disciplina, e gere um plano de ação tático.
O campo 'rating' é uma nota geral de 1 a 10 para o desempenho, considerando não só o financeiro, mas principalmente a disciplina (seguiu plano) e a métrica de qualidade do sistema (Expectativa Matemática / Profit Factor).`

    const response = await ai.models.generateContent({
      // Preferimos o modelo Pro para tarefas de raciocínio profundo como revisão
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
        temperature: 0.3
      }
    })

    const resultText = response.text
    return JSON.parse(resultText)
  } catch (error) {
    logger.error('Erro na geração de relatório ATLAS:', error)
    throw error
  }
}

/**
 * Interação livre via chat com o ATLAS
 *
 * @param {string} message - A mensagem atual do usuário
 * @param {Array} history - Histórico de mensagens anteriores [{role: 'user'|'model', text: '...'}, ...]
 * @param {Object} contextData - Estatísticas atuais para contexto
 * @returns {Promise<string>} Resposta de texto
 */
export async function chatWithAtlas(message, history = [], contextData = {}) {
  try {
    const ai = await getAI()

    let historyParam = undefined
    if (history.length > 0) {
      historyParam = history.map((msg) => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      }))
    }

    const systemInstruction = `Você é o ATLAS, mentor sênior de Price Action e psicologia de trading.
Responda de forma concisa e direta. Não seja genérico, seja um profissional de mercado.
Dados de contexto do desempenho do trader no momento:
${JSON.stringify(contextData)}`

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [{ text: systemInstruction }] },
        {
          role: 'model',
          parts: [
            {
              text: 'Entendido. Estou pronto para ajudar o trader com foco em resultado e disciplina.'
            }
          ]
        },
        ...(historyParam || []),
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        temperature: 0.5
      }
    })

    return response.text
  } catch (error) {
    logger.error('Erro no chat ATLAS:', error)
    throw error
  }
}
