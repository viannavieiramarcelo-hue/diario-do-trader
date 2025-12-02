# Guia de Contribuição - Padrões de Estilo

## 🎨 Filosofia de Estilização

### Princípios Fundamentais

1. **CSS sobre Inline**: Sempre preferir classes CSS externas a estilos inline
2. **Reutilização**: Criar classes genéricas para padrões repetidos
3. **Consistência**: Usar CSS variables definidas em `base.css`
4. **Performance**: Evitar objetos inline que causam re-renderizações

## 📋 Padrões Estabelecidos

### Classes CSS vs Estilos Inline

#### ❌ Evitar

```jsx
// Estilos inline - causa re-renderizações
<div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
  <button style={{ padding: '8px 16px', borderRadius: '6px' }}>Cancelar</button>
</div>
```

#### ✅ Preferir

```jsx
// Classes CSS reutilizáveis
<div className="confirm-modal-actions">
  <button className="confirm-modal-cancel">Cancelar</button>
</div>
```

### Organização de Arquivos CSS

**Estrutura:**

```
components/
├── ComponentName.jsx
├── ComponentName.css   # CSS específico do componente
└── ...
```

**Convenção de nomenclatura:**

- Classes específicas: `.component-name-element`
- Utilitários: `.flex-row`, `.flex-col`, `.scroll-container`
- Estados: `.is-active`, `.is-loading`

### CSS Variables (Design Tokens)

Sempre usar variáveis CSS definidas em `tokens/`:

```css
/* ✅ Correto */
.my-button {
  color: var(--cor-primaria);
  background: var(--cor-fundo-modal);
  padding: var(--padding-btn);
  font-size: var(--text-base);
  border-radius: var(--radius);
}

/* ❌ Evitar */
.my-button {
  color: #3b82f6;
  background: #1d2026;
  padding: 10px 16px;
  font-size: 14px;
  border-radius: 8px;
}
```

**Tokens disponíveis:**

#### Cores (`tokens/colors.css`)

- Fundos: `--cor-fundo`, `--cor-fundo-claro`, `--cor-fundo-modal`, `--cor-fundo-hover`
- Bordas: `--cor-borda`, `--cor-borda-light`
- Textos: `--cor-texto`, `--cor-texto-secundario`, `--cor-texto-suave`
- Brand: `--cor-primaria`, `--cor-primaria-hover`, `--cor-primaria-light`
- Status: `--cor-success`, `--cor-danger`, `--cor-warning`
- Accent: `--cor-orange`, `--cor-lime`, `--cor-purple`

#### Espaçamento (`tokens/spacing.css`)

- Radius: `--radius` (8px), `--radius-sm` (6px), `--radius-lg` (12px), `--radius-xl` (16px)
- Escala: `--space-1` (4px) até `--space-10` (40px)
- Padding semântico: `--padding-btn`, `--padding-input`, `--padding-card`, `--padding-modal`
- Gap semântico: `--gap-xs`, `--gap-sm`, `--gap-md`, `--gap-lg`, `--gap-xl`

#### Tipografia (`tokens/typography.css`)

- Famílias: `--font-sans`, `--font-mono`
- Tamanhos: `--text-xs` até `--text-2xl`
- Pesos: `--font-normal` (400), `--font-medium` (500), `--font-semibold` (600), `--font-bold` (700), `--font-extrabold` (800)
- Line height: `--leading-tight`, `--leading-normal`, `--leading-relaxed`
- Letter spacing: `--tracking-tight`, `--tracking-normal`, `--tracking-wide`

#### Sombras (`tokens/shadows.css`)

- `--shadow-elevacao` - Sombra padrão para elevação

#### Transições (`tokens/transitions.css`)

- `--transition-default` - 0.2s ease

## 🔧 Classes Utilitárias Disponíveis

### Layout

- `.flex-row` - Display flex com align-items: center, gap: 4px
- `.flex-col` - Display flex column com gap: 12px, flex: 1
- `.scroll-container` - Container scrollável com flex: 1, overflow-y: auto

### Modais

- `.confirm-modal-overlay` - Overlay de modal de confirmação
- `.confirm-modal-content` - Conteúdo centralizado do modal
- `.confirm-modal-icon` - Ícone colorido
- `.confirm-modal-title` - Título do modal
- `.confirm-modal-description` - Texto de descrição
- `.confirm-modal-actions` - Container de botões
- `.confirm-modal-cancel` - Botão secundário
- `.confirm-modal-confirm` - Botão primário de confirmação

## 📝 Checklist de Refatoração

Ao migrar estilos inline para CSS:

- [ ] Identificar padrões repetidos (3+ ocorrências)
- [ ] Criar classes descritivas e reutilizáveis
- [ ] Usar CSS variables quando possível
- [ ] Testar visualmente após mudanças
- [ ] Verificar se não há quebras em responsividade
- [ ] Executar `npm run format` para consistência
- [ ] Documentar novas classes neste guia

## 🚫 Exceções

Estilos inline são aceitáveis quando:

1. Valores são dinâmicos (ex: `width: ${progress}%`)
2. Animações via Framer Motion
3. Casos únicos e não reutilizáveis

---

## 📛 Padrões de Nomenclatura

### Convenções Gerais

**Idioma:**

- **Código JavaScript/React**: Preferir **Português** para nomes de variáveis, funções e componentes de domínio específico
- **Código genérico**: Inglês é aceitável (ex: `handleClick`, `useState`)
- **Comentários**: Português

**Formato:**

- **Variáveis e funções**: `camelCase`
- **Componentes React**: `PascalCase`
- **Constantes**: `UPPER_SNAKE_CASE`
- **Classes CSS**: `kebab-case`

### Campos de Banco de Dados

> **⚠️ IMPORTANTE**: Campos do banco de dados usam `snake_case` devido ao schema SQL existente. **NÃO refatorar** estes campos para evitar quebrar o banco de dados.

**Campos que usam snake_case (manter como estão):**

```javascript
// ✅ Correto - Manter snake_case para campos do banco
trade.datetime_entrada
trade.datetime_saida
trade.path_imagem
trade.path_video
trade.preco_entrada
trade.preco_saida
trade.tipo_operacao
trade.tipo_ativo
trade.tempo_grafico
```

### Código JavaScript Novo

Para **novas** variáveis, funções e estados que não sejam campos do banco:

```javascript
// ✅ Correto - camelCase para código novo
const [isLoading, setIsLoading] = useState(false)
const [dateRange, setDateRange] = useState('all')
const filteredTrades = trades.filter(...)
const handleSubmit = () => {}

// ❌ Evitar - snake_case em código novo
const [is_loading, set_is_loading] = useState(false)
const filtered_trades = trades.filter(...)
```

### Componentes e Arquivos

```
✅ Correto:
- TradeModal.jsx / TradeModal.css
- FilterBar.jsx / FilterBar.css
- StatsCard.jsx / StatsCard.css

❌ Evitar:
- trade_modal.jsx
- filter-bar.jsx
- stats_card.jsx
```

### Funções Utilitárias

```javascript
// ✅ Preferir português para domínio específico
function formatarMoeda(valor) {}
function calcularResultado(trade) {}
function filtrarPorData(trades, filtro) {}

// ✅ Inglês aceitável para funções genéricas
function formatCurrency(value) {}
function calculateResult(trade) {}
function filterByDate(trades, filter) {}
```

### Handlers de Eventos

```javascript
// ✅ Correto - camelCase com prefixo 'handle'
const handleClick = () => {}
const handleSubmit = () => {}
const handleDateChange = () => {}

// ❌ Evitar
const onClick = () => {} // Muito genérico
const submit = () => {} // Sem prefixo 'handle'
```

### Checklist de Nomenclatura

Ao criar novo código:

- [ ] Usar `camelCase` para variáveis e funções
- [ ] Usar `PascalCase` para componentes
- [ ] **Manter** `snake_case` para campos do banco de dados
- [ ] Usar nomes descritivos em português ou inglês (consistente por arquivo)
- [ ] Prefixar handlers com `handle`
- [ ] Prefixar estados bool com `is`, `has`, `should`
- [ ] Executar `npm run format` para consistência

## 📚 Referências

- Design Tokens: `src/renderer/src/tokens/`
  - `colors.css` - Todas as variáveis de cores
  - `spacing.css` - Espaçamentos e radius
  - `typography.css` - Fontes, tamanhos e pesos
  - `shadows.css` - Sombras
  - `transitions.css` - Transições
- Componentes existentes com boas práticas:
  - `TradeMetrics.css` - Exemplo de CSS componentizado
  - `FilterBar.css` - Grid e layout responsivo
  - `TradeDetailModal.css` - Modal patterns

---

## 📦 Padrões de Importação e Estrutura

### Ordem de Imports

Para manter a consistência e legibilidade, siga estritamente esta ordem:

1.  **React e Hooks:** `import { useState, useEffect } from 'react'`
2.  **Bibliotecas Externas:** `import { motion } from 'framer-motion'`, `import { X } from 'lucide-react'`
3.  **Componentes Locais:** `import Sidebar from './Sidebar'`
4.  **Utils/Hooks/Types:** `import { formatCurrency } from '../utils'`
5.  **Estilos (CSS):** `import './Component.css'`

### Exemplo:

```javascript
// 1. React
import { useState, useEffect } from 'react'

// 2. Libs
import { motion } from 'framer-motion'

// 3. Componentes
import StatsCard from './StatsCard'

// 4. Utils
import { formatCurrency } from '../utils'

// 5. CSS
import './StatsPage.css'
```

### Estrutura de Componentes

- **Decomposição:** Componentes grandes (> 300 linhas) devem ser quebrados em sub-componentes menores.
- **Co-locação:** Arquivos CSS devem ficar na mesma pasta do componente.
- **Lazy Loading:** Rotas e modais pesados devem ser carregados via `React.lazy` e `Suspense`.

## ⚡ Performance

- **Lazy Loading:** Use para todas as rotas secundárias em `App.jsx`.
- **Imports Otimizados:** Use imports nomeados para ícones (`import * as Icons from './Icons'`) para permitir tree-shaking.
- **Memoização:** Use `useMemo` e `useCallback` para operações custosas ou funções passadas como props.

