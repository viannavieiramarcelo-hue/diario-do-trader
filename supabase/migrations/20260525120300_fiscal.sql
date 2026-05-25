-- Controle fiscal: DARF mensal + IRRF consolidado por pregão

CREATE TABLE public.darf_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,

  month_key TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('DAY_TRADE', 'SWING_TRADE')),
  valor_esperado NUMERIC(14, 2) NOT NULL,
  valor_pago NUMERIC(14, 2),
  data_vencimento TEXT NOT NULL,
  data_pagamento TEXT,
  status TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'PAGO', 'ATRASADO')),
  observacoes TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (user_id, month_key, tipo)
);

CREATE TRIGGER darf_payments_set_updated_at
  BEFORE UPDATE ON public.darf_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.pregao_fiscal (
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,

  irrf_retido NUMERIC(14, 2) NOT NULL DEFAULT 0,
  liquido_fiscal_dia NUMERIC(14, 2) NOT NULL DEFAULT 0,
  irrf_manual_override BOOLEAN NOT NULL DEFAULT false,

  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  PRIMARY KEY (user_id, date_key)
);

CREATE TRIGGER pregao_fiscal_set_updated_at
  BEFORE UPDATE ON public.pregao_fiscal
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

COMMENT ON TABLE public.darf_payments IS 'DARF — um registro por usuário/mês/tipo';
COMMENT ON TABLE public.pregao_fiscal IS 'IRRF consolidado por dia de pregão';
