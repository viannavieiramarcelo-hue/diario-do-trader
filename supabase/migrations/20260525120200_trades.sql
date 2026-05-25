-- Tabela principal de operações (espelha SQLite migrations 001–018)

CREATE TABLE public.trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,

  -- Operacional
  categoria TEXT,
  ativo TEXT NOT NULL,
  tipo_ativo TEXT,
  setup TEXT,
  tipo_operacao TEXT NOT NULL CHECK (tipo_operacao IN ('Compra', 'Venda')),
  tipo_ordem TEXT,
  tempo_grafico TEXT,

  -- Preços e quantidades
  preco_entrada NUMERIC(14, 4) NOT NULL CHECK (preco_entrada > 0),
  preco_saida NUMERIC(14, 4),
  preco_stop NUMERIC(14, 4),
  preco_alvo NUMERIC(14, 4),
  qtd_contratos NUMERIC(14, 4) NOT NULL CHECK (qtd_contratos > 0),
  valor_tick NUMERIC(14, 4) NOT NULL CHECK (valor_tick > 0),

  -- Custos / fiscal por trade
  custo_operacional NUMERIC(14, 2) DEFAULT 0,
  irrf_descontado NUMERIC(14, 2) DEFAULT 0,

  -- Datas (formato legado do app: YYYY-MM-DD HH:MM:SS)
  datetime_entrada TEXT NOT NULL,
  datetime_saida TEXT,

  -- Mídia (paths no Supabase Storage — Fase 5)
  path_imagem TEXT,
  path_video TEXT,

  -- Diário / narrativa
  contexto TEXT,
  execucao TEXT,
  aprendizado TEXT,

  -- Comportamental
  seguiu_plano BOOLEAN,
  estado_emocional TEXT CHECK (
    estado_emocional IS NULL
    OR estado_emocional IN ('Calmo', 'Ansioso', 'Eufórico', 'Medo', 'Tilt')
  ),
  nota_execucao SMALLINT CHECK (
    nota_execucao IS NULL OR (nota_execucao >= 1 AND nota_execucao <= 5)
  ),
  contexto_mercado TEXT CHECK (
    contexto_mercado IS NULL
    OR contexto_mercado IN ('Tendência Alta', 'Tendência Baixa', 'Lateral', 'Abertura')
  ),

  -- ATLAS / IA
  narrativa_bruta TEXT,
  atlas_analysis TEXT,
  modelo_al_brooks TEXT,
  mfe NUMERIC(14, 4),
  mae NUMERIC(14, 4),

  -- Risco planejado (snapshot no save)
  risco_planejado_brl NUMERIC(14, 2),
  risco_pts_ate_stop NUMERIC(14, 4),

  is_favorite BOOLEAN NOT NULL DEFAULT false,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT trades_ativo_format CHECK (ativo ~ '^[A-Z0-9]+$'),
  CONSTRAINT trades_datetime_saida_order CHECK (
    datetime_saida IS NULL
    OR datetime_entrada IS NULL
    OR datetime_saida >= datetime_entrada
  )
);

CREATE TRIGGER trades_set_updated_at
  BEFORE UPDATE ON public.trades
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

COMMENT ON TABLE public.trades IS 'Operações de trading — tenant = user_id';
COMMENT ON COLUMN public.trades.path_imagem IS 'Path relativo no bucket trade-media';
COMMENT ON COLUMN public.trades.datetime_entrada IS 'Texto YYYY-MM-DD HH:MM:SS (compatível com app Electron legado)';
