import { getPreference } from './database/userPreferences.js'
import {
  buildSetupStandardizationBlock,
  getSetupContextForAtlas,
  rememberAtlasSetup,
  truncateAtlasField,
  getDailyContextForAtlas,
  buildDailyContextBlock
} from './atlasSetupMemory.js'
import logger from './logger.js'

const ATLAS_FIELD_LIMITS = {
  contexto_texto: 700,
  execucao_texto: 500,
  aprendizado_texto: 500
}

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
    const [setupContext, dailyTrades] = await Promise.all([
      getSetupContextForAtlas(),
      getDailyContextForAtlas()
    ])
    const setupBlock = buildSetupStandardizationBlock(setupContext)
    const dailyContextBlock = buildDailyContextBlock(dailyTrades)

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
        setup_termos_narrativa: { type: 'STRING' },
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
        'seguiu_plano',
        'contexto_texto',
        'execucao_texto',
        'aprendizado_texto'
      ]
    }

    const prompt = `Você é o ATLAS, mentor sênior de Price Action (metodologia Al Brooks) e psicologia de trading.

O trader escreveu uma narrativa livre sobre um trade. Sua missão tem duas camadas:
1) Extrair campos estruturados (classificações, notas, setup canônico).
2) Reescrever o conteúdo nos três campos de diário como se FOSSE O PRÓPRIO TRADER — em 1ª pessoa, tom de diário pessoal, incorporando leitura Brooksiana do mercado.

NÃO invente preços, horários, ticks ou resultados que não estejam na narrativa. Pode inferir leitura técnica (estrutura, always-in, tipo de barra, H1/H2, MTR, FBO, trading range, climactic, etc.) quando o texto permitir.

--- CAMPOS ESTRUTURADOS (mentor / classificação) ---
- "atlas_analysis": Feedback do mentor em 3ª pessoa — parágrafo curto (máx. 4–5 linhas), direto, técnico e comportamental. Sem rodeios.
- "modelo_al_brooks": Classificação Brooks principal (ex.: H2, MTR, FBO, Climactic Reversal, Breakout Pullback).
- "contexto_mercado": Tendência Alta | Tendência Baixa | Lateral | Abertura.
- "estado_emocional": Calmo | Ansioso | Eufórico | Medo | Tilt.
- "nota_execucao": 1 a 5 (1 = péssima/violação grave, 5 = execução alinhada ao plano).
- "seguiu_plano": true ou false (boolean JSON).
- "direcao": Compra ou Venda.

${setupBlock}
${dailyContextBlock ? '\n' + dailyContextBlock + '\n' : ''}
--- CAMPOS DE DIÁRIO (1ª pessoa — como o trader escreveria depois de organizar o pensamento) ---
Escreva em português do Brasil. Parágrafos livres; pode usar markdown leve (negrito, listas) se facilitar a leitura. Não seja telegráfico nem genérico.

- "contexto_texto" → preenche "Contexto & Gatilho". MÁXIMO ${ATLAS_FIELD_LIMITS.contexto_texto} caracteres.
  Foco: cenário macro e estrutura do gráfico (always-in, tendência vs range), por que o mercado "convidava" a operar, gatilho/setup e lógica da entrada. Vocabulário Brooks quando couber.

- "execucao_texto" → preenche "Execução & Sentimento". MÁXIMO ${ATLAS_FIELD_LIMITS.execucao_texto} caracteres.
  Foco: como entrou, gerenciou e saiu; aderência ao plano; o que sentiu no momento (ansiedade, confiança, tilt, euforia). Honesto, sem romantizar.

- "aprendizado_texto" → preenche "Lição Aprendida". MÁXIMO ${ATLAS_FIELD_LIMITS.aprendizado_texto} caracteres.
  Foco: uma lição clara e acionável — regra reforçada ou erro a não repetir. Tom de compromisso consigo mesmo ("Na próxima…", "Só volto a…").

Respeite rigorosamente os limites de caracteres nos três campos de diário.

Narrativa do Trader:
"""
${narrativa_bruta}
"""`

    if (dailyTrades.length > 0) {
      logger.info(`ATLAS: ${dailyTrades.length} trade(s) do dia injetado(s) no contexto.`)
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
        temperature: 0.35
      }
    })

    const resultText = response.text
    logger.info(`ATLAS raw response: ${resultText}`)
    const parsed = JSON.parse(resultText)

    parsed.contexto_texto = truncateAtlasField(
      parsed.contexto_texto,
      ATLAS_FIELD_LIMITS.contexto_texto
    )
    parsed.execucao_texto = truncateAtlasField(
      parsed.execucao_texto,
      ATLAS_FIELD_LIMITS.execucao_texto
    )
    parsed.aprendizado_texto = truncateAtlasField(
      parsed.aprendizado_texto,
      ATLAS_FIELD_LIMITS.aprendizado_texto
    )

    await rememberAtlasSetup(parsed)

    const { setup_termos_narrativa: _alias, ...forClient } = parsed
    return forClient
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
