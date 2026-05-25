-- Fase 2.1 — extensões e funções compartilhadas
-- Projeto: diario-do-trader (dev + prod)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Atualiza updated_at em triggers BEFORE UPDATE
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
