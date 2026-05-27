# Diário do Trader

[![CI](https://github.com/viannavieiramarcelo-hue/diario-do-trader/actions/workflows/ci.yml/badge.svg)](https://github.com/viannavieiramarcelo-hue/diario-do-trader/actions/workflows/ci.yml)

Aplicação **web/SaaS** para registro, análise fiscal (IRPF/DARF) e estatísticas de operações na B3 (Day Trade e Swing Trade).

**Stack:** React 19 · Vite 5 · Supabase (Auth, Postgres, Storage, Edge Functions) · deploy na [Vercel](https://vercel.com).

> Não há versão desktop/Electron. O runtime é 100% browser + Supabase.

---

## Pré-requisitos

| Ferramenta                                | Versão                             |
| ----------------------------------------- | ---------------------------------- |
| [Node.js](https://nodejs.org/)            | ≥ 20 (`engines` em `package.json`) |
| npm                                       | incluído com Node                  |
| Projeto [Supabase](https://supabase.com/) | dev (gratuito)                     |
| Supabase CLI                              | via `npx` (scripts npm)            |

Opcional: conta Vercel para preview/produção; [Sentry](https://sentry.io) para monitoramento frontend.

---

## Início rápido (desenvolvimento local)

Siga apenas estes passos para rodar o app:

### 1. Clonar e instalar

```bash
git clone https://github.com/viannavieiramarcelo-hue/diario-do-trader.git
cd diario-do-trader
npm install
```

### 2. Variáveis de ambiente

```bash
cp .env.example .env
```

Edite `.env` e preencha (Dashboard Supabase → **Project Settings**):

| Variável                 | Onde obter                                          |
| ------------------------ | --------------------------------------------------- |
| `SUPABASE_PROJECT_REF`   | General → **Reference ID** (CLI)                    |
| `VITE_SUPABASE_URL`      | API → **Project URL** (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | API → **anon public** key                           |

O build de produção (`npm run build`) **falha** se `VITE_SUPABASE_*` estiver ausente ou for placeholder do `.env.example`.

### 3. Auth no Supabase (projeto dev)

Em **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:5173`
- **Redirect URLs:** `http://localhost:5173/**` e `http://localhost:5174/**`

### 4. Banco e Storage

Aplique as migrations em `supabase/migrations/` no projeto Supabase:

```bash
npm run supabase:login
npm run supabase:link
npx supabase db push
```

Alternativa: copiar/colar cada `.sql` no **SQL Editor** do Dashboard (ordem pelo prefixo numérico).

Isso cria tabelas (`trades`, fiscal, preferências), RLS, bucket `trade-media` (somente imagens) e políticas de Storage.

### 5. Subir o frontend

```bash
npm run dev
```

Abra [http://localhost:5173](http://localhost:5173), crie uma conta (**Sign up**) e use o diário.

---

## Scripts npm

Comandos definidos em `package.json`:

| Script                            | Descrição                                                        |
| --------------------------------- | ---------------------------------------------------------------- |
| `npm run dev`                     | Servidor Vite de desenvolvimento (porta 5173)                    |
| `npm run build`                   | Build de produção em `dist-web/` (valida `VITE_SUPABASE_*`)      |
| `npm run preview`                 | Preview local do build (`dist-web/`, porta 4173)                 |
| `npm run lint`                    | ESLint                                                           |
| `npm run format`                  | Prettier em todo o repo                                          |
| `npm test`                        | Jest (unitários + componentes)                                   |
| `npm run test:watch`              | Jest em modo watch                                               |
| `npm run test:coverage`           | Jest com cobertura                                               |
| `npm run test:verbose`            | Jest verboso                                                     |
| `npm run test:math`               | Subconjunto: utilitários financeiros                             |
| `npm run supabase:login`          | Login na Supabase CLI                                            |
| `npm run supabase:link`           | Liga o repo ao projeto remoto (`SUPABASE_PROJECT_REF` no `.env`) |
| `npm run supabase:deploy:atlas`   | Deploy das Edge Functions ATLAS + `account-delete`               |
| `npm run supabase:secrets:gemini` | _(legado)_ secret de plataforma — **não usado no MVP BYOK**      |

---

## ATLAS (mentor IA)

No MVP, o ATLAS usa **BYOK**: cada usuário informa a própria chave Gemini em **Configurações**. Não é necessário `GEMINI_API_KEY` da plataforma nas Edge Functions.

Para ATLAS funcionar no web:

1. Migrations aplicadas (incl. `user_atlas_credentials`).
2. Edge Functions deployadas:

   ```bash
   npm run supabase:login
   npm run supabase:link
   npm run supabase:deploy:atlas
   ```

3. Secret **CORS** no Supabase (Dashboard → Edge Functions → Secrets):
   - `CORS_ALLOWED_ORIGINS` = URL do frontend (ex.: `https://seu-app.vercel.app`)
   - Várias origens separadas por vírgula.

Detalhes adicionais (retenção, audit log, planos): comentários em `.env.example`.

---

## Deploy na Vercel

1. Importe o repositório GitHub na Vercel.
2. **Build command:** `npm run build` (já em `vercel.json`)
3. **Output directory:** `dist-web`
4. **Environment variables** (Production + Preview):

   | Nome                     | Valor                               |
   | ------------------------ | ----------------------------------- |
   | `VITE_SUPABASE_URL`      | URL do projeto Supabase de produção |
   | `VITE_SUPABASE_ANON_KEY` | anon key de produção                |

5. Atualize `CORS_ALLOWED_ORIGINS` no Supabase com a URL `.vercel.app` (ou domínio customizado).
6. Em Supabase Auth, adicione a URL de produção em **Site URL** e **Redirect URLs**.

Opcional: `VITE_SENTRY_DSN`, `VITE_SENTRY_ENVIRONMENT`, `VITE_SENTRY_ENABLED` — ver `.env.example`.

---

## Estrutura do repositório

```
src/                 Frontend React (páginas, componentes, hooks, services)
src/shared/          Validação, fiscal, backup, planos (compartilhado)
supabase/
  migrations/        Schema Postgres + Storage + RLS
  functions/         Edge Functions (ATLAS, exclusão de conta)
dist-web/            Saída do Vite (gitignored)
vercel.json          SPA rewrites, CSP e headers de segurança
.env.example         Template de variáveis (copiar para .env)
scripts/             Utilitários CLI (ex.: supabase-link.mjs)
```

Convenções de código: `STYLE_GUIDE.md`.

---

## Testes e qualidade

```bash
npm run lint
npm test
npm run build
```

Antes de abrir PR, garanta que os três comandos passam localmente.

---

## CI (GitHub Actions)

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — dispara em push/PR para `main`.

| Job                  | O que faz                                                                 |
| -------------------- | ------------------------------------------------------------------------- |
| **Lint & test**      | `npm run lint` + `npm test`                                               |
| **Build env gate**   | `npm run build` **sem** `VITE_SUPABASE_*` — deve **falhar** (gate Fase 5) |
| **Build production** | `npm run build` com secrets — deve **passar**                             |

### Secrets obrigatórios no GitHub

Em **Settings → Secrets and variables → Actions**, crie:

| Secret                   | Valor                                 |
| ------------------------ | ------------------------------------- |
| `VITE_SUPABASE_URL`      | URL do projeto Supabase (dev ou prod) |
| `VITE_SUPABASE_ANON_KEY` | anon public key do mesmo projeto      |

Sem esses secrets, o job **Build production** falha de propósito (mesmo gate do `npm run build` local sem `.env`).

O job **Build env gate** não usa secrets: valida que o build de produção não roda “vazio”.

---

## Solução de problemas

| Sintoma                        | Verificar                                                                                |
| ------------------------------ | ---------------------------------------------------------------------------------------- |
| Tela em branco / erro Supabase | `.env` com URL e anon key reais; reinicie `npm run dev`                                  |
| Build falha no CI/Vercel       | `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no painel do host                         |
| `supabase:link` falha          | `SUPABASE_PROJECT_REF` no `.env`; rode `npm run supabase:login` antes                    |
| ATLAS: Edge Function error     | `npm run supabase:deploy:atlas` + `CORS_ALLOWED_ORIGINS`                                 |
| Imagens não carregam           | Migration `20260525120600_storage_trade_media.sql` aplicada; bucket `trade-media` existe |
| Login não redireciona          | Redirect URLs do Auth incluem a origem exata (localhost ou Vercel)                       |
| CI: Build production falha     | Secrets `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no GitHub Actions                 |

---

## Licença e autor

Marcelo Vianna Vieira — ver `package.json` (`author`, `homepage`).
