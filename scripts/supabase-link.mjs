/**
 * Liga o repo local ao projeto Supabase via CLI.
 * Lê SUPABASE_PROJECT_REF de process.env ou do arquivo .env na raiz.
 */

import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

function loadDotEnv() {
  const envPath = resolve(process.cwd(), '.env')
  if (!existsSync(envPath)) return

  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    const separator = trimmed.indexOf('=')
    if (separator === -1) continue

    const key = trimmed.slice(0, separator).trim()
    const value = trimmed.slice(separator + 1).trim()
    if (key && process.env[key] == null) {
      process.env[key] = value
    }
  }
}

loadDotEnv()

const projectRef = process.env.SUPABASE_PROJECT_REF?.trim()

if (!projectRef || projectRef === 'seu-project-ref') {
  console.error(
    [
      '[supabase:link] SUPABASE_PROJECT_REF ausente ou placeholder.',
      'Copie .env.example → .env e preencha SUPABASE_PROJECT_REF.',
      'Dashboard Supabase → Project Settings → General → Reference ID'
    ].join('\n')
  )
  process.exit(1)
}

execSync(`npx supabase link --project-ref ${projectRef}`, { stdio: 'inherit' })
