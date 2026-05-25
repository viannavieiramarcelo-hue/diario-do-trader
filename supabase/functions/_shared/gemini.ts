import { GoogleGenAI } from 'npm:@google/genai@2.1.0'

import { ATLAS_MODEL } from './atlas/constants.ts'

type JsonSchema = Record<string, unknown>

type GenerateJsonOptions = {
  apiKey: string
  prompt: string
  responseSchema: JsonSchema
  temperature: number
}

type ChatTurn = {
  role: 'user' | 'model'
  parts: Array<{ text: string }>
}

type GenerateTextOptions = {
  apiKey: string
  contents: ChatTurn[]
  temperature: number
}

function createClient(apiKey: string) {
  return new GoogleGenAI({ apiKey })
}

export async function generateJsonContent<T>(options: GenerateJsonOptions): Promise<T> {
  const ai = createClient(options.apiKey)
  const response = await ai.models.generateContent({
    model: ATLAS_MODEL,
    contents: options.prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: options.responseSchema,
      temperature: options.temperature
    }
  })

  const text = response.text
  if (!text) {
    throw new Error('Resposta vazia do Gemini.')
  }

  return JSON.parse(text) as T
}

export async function generateTextContent(options: GenerateTextOptions): Promise<string> {
  const ai = createClient(options.apiKey)
  const response = await ai.models.generateContent({
    model: ATLAS_MODEL,
    contents: options.contents,
    config: {
      temperature: options.temperature
    }
  })

  const text = response.text
  if (!text) {
    throw new Error('Resposta vazia do Gemini.')
  }

  return text
}
