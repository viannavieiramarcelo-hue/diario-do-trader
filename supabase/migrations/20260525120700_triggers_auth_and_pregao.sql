-- Fase 2.4 — Triggers: updated_at, handle_new_user, recálculo pregao_fiscal
-- Idempotente: pode rodar mesmo se partes já existirem nas migrations 2.1

-- ---------------------------------------------------------------------------
-- updated_at (reforço)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS user_preferences_set_updated_at ON public.user_preferences;
CREATE TRIGGER user_preferences_set_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trades_set_updated_at ON public.trades;
CREATE TRIGGER trades_set_updated_at
  BEFORE UPDATE ON public.trades
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS darf_payments_set_updated_at ON public.darf_payments;
CREATE TRIGGER darf_payments_set_updated_at
  BEFORE UPDATE ON public.darf_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS pregao_fiscal_set_updated_at ON public.pregao_fiscal;
CREATE TRIGGER pregao_fiscal_set_updated_at
  BEFORE UPDATE ON public.pregao_fiscal
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- handle_new_user → profiles
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Helpers fiscais (espelham @shared/fiscal/pregaoFiscalCore.js)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trade_date_key(p_datetime_entrada TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_datetime_entrada IS NULL OR length(trim(p_datetime_entrada)) < 10 THEN NULL
    ELSE left(trim(p_datetime_entrada), 10)
  END;
$$;

CREATE OR REPLACE FUNCTION public.trade_is_day_trade(p_entrada TEXT, p_saida TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT p_saida IS NOT NULL
    AND p_entrada IS NOT NULL
    AND public.trade_date_key(p_entrada) = public.trade_date_key(p_saida);
$$;

CREATE OR REPLACE FUNCTION public.trade_liquido_fiscal(
  p_tipo_operacao TEXT,
  p_preco_entrada NUMERIC,
  p_preco_saida NUMERIC,
  p_qtd_contratos NUMERIC,
  p_valor_tick NUMERIC,
  p_custo_operacional NUMERIC
)
RETURNS NUMERIC
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_mult INTEGER;
  v_pontos NUMERIC;
  v_bruto NUMERIC;
BEGIN
  IF p_preco_saida IS NULL THEN
    RETURN 0;
  END IF;

  v_mult := CASE
    WHEN lower(trim(coalesce(p_tipo_operacao, ''))) IN ('compra', 'buy', 'long') THEN 1
    ELSE -1
  END;

  v_pontos := round((p_preco_saida - p_preco_entrada) * v_mult, 2);
  v_bruto := round(v_pontos * p_valor_tick * p_qtd_contratos, 2);
  RETURN round(v_bruto - coalesce(p_custo_operacional, 0), 2);
END;
$$;

-- ---------------------------------------------------------------------------
-- Recálculo de IRRF do pregão + rateio em trades.irrf_descontado
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.recalculate_pregao_fiscal(p_user_id UUID, p_date_key TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_liquido_dia NUMERIC(14, 2) := 0;
  v_irrf_auto NUMERIC(14, 2) := 0;
  v_irrf_dia NUMERIC(14, 2) := 0;
  v_manual BOOLEAN := false;
  v_manual_irrf NUMERIC(14, 2) := 0;
  v_positive_sum NUMERIC(14, 2) := 0;
  v_pos_count INTEGER := 0;
  v_pos_index INTEGER := 0;
  v_assigned NUMERIC(14, 2) := 0;
  v_share NUMERIC(14, 2) := 0;
  r RECORD;
BEGIN
  IF p_user_id IS NULL OR p_date_key IS NULL THEN
    RETURN;
  END IF;

  PERFORM set_config('app.recalculating_pregao', 'true', true);

  SELECT coalesce(sum(
    CASE
      WHEN public.trade_is_day_trade(t.datetime_entrada, t.datetime_saida)
        AND t.preco_saida IS NOT NULL
      THEN public.trade_liquido_fiscal(
        t.tipo_operacao,
        t.preco_entrada,
        t.preco_saida,
        t.qtd_contratos,
        t.valor_tick,
        t.custo_operacional
      )
      ELSE 0
    END
  ), 0)
  INTO v_liquido_dia
  FROM public.trades t
  WHERE t.user_id = p_user_id
    AND public.trade_date_key(t.datetime_entrada) = p_date_key;

  v_liquido_dia := round(v_liquido_dia, 2);
  v_irrf_auto := CASE WHEN v_liquido_dia > 0 THEN round(v_liquido_dia * 0.01, 2) ELSE 0 END;

  SELECT pf.irrf_manual_override, pf.irrf_retido
  INTO v_manual, v_manual_irrf
  FROM public.pregao_fiscal pf
  WHERE pf.user_id = p_user_id
    AND pf.date_key = p_date_key;

  v_manual := coalesce(v_manual, false);

  IF v_manual THEN
    v_irrf_dia := round(greatest(coalesce(v_manual_irrf, 0), 0), 2);
  ELSE
    v_irrf_dia := v_irrf_auto;
  END IF;

  INSERT INTO public.pregao_fiscal (
    user_id,
    date_key,
    irrf_retido,
    liquido_fiscal_dia,
    irrf_manual_override
  )
  VALUES (p_user_id, p_date_key, v_irrf_dia, v_liquido_dia, v_manual)
  ON CONFLICT (user_id, date_key) DO UPDATE SET
    liquido_fiscal_dia = EXCLUDED.liquido_fiscal_dia,
    irrf_retido = CASE
      WHEN public.pregao_fiscal.irrf_manual_override THEN public.pregao_fiscal.irrf_retido
      ELSE EXCLUDED.irrf_retido
    END,
    updated_at = now();

  CREATE TEMP TABLE IF NOT EXISTS tmp_pregao_trade_alloc (
    trade_id UUID PRIMARY KEY,
    lf NUMERIC(14, 2) NOT NULL DEFAULT 0,
    share NUMERIC(14, 2) NOT NULL DEFAULT 0
  ) ON COMMIT DROP;

  TRUNCATE tmp_pregao_trade_alloc;

  INSERT INTO tmp_pregao_trade_alloc (trade_id, lf)
  SELECT
    t.id,
    CASE
      WHEN public.trade_is_day_trade(t.datetime_entrada, t.datetime_saida)
        AND t.preco_saida IS NOT NULL
      THEN public.trade_liquido_fiscal(
        t.tipo_operacao,
        t.preco_entrada,
        t.preco_saida,
        t.qtd_contratos,
        t.valor_tick,
        t.custo_operacional
      )
      ELSE 0
    END
  FROM public.trades t
  WHERE t.user_id = p_user_id
    AND public.trade_date_key(t.datetime_entrada) = p_date_key;

  SELECT count(*), coalesce(sum(lf), 0)
  INTO v_pos_count, v_positive_sum
  FROM tmp_pregao_trade_alloc
  WHERE lf > 0;

  v_pos_index := 0;
  v_assigned := 0;

  FOR r IN
    SELECT trade_id, lf
    FROM tmp_pregao_trade_alloc
    WHERE lf > 0
    ORDER BY trade_id
  LOOP
    v_pos_index := v_pos_index + 1;
    IF v_positive_sum > 0 THEN
      IF v_pos_index = v_pos_count THEN
        v_share := round(greatest(0, v_irrf_dia - v_assigned), 2);
      ELSE
        v_share := round((v_irrf_dia * r.lf) / v_positive_sum, 2);
        v_assigned := round(v_assigned + v_share, 2);
      END IF;
    ELSE
      v_share := 0;
    END IF;

    UPDATE tmp_pregao_trade_alloc
    SET share = v_share
    WHERE trade_id = r.trade_id;
  END LOOP;

  UPDATE public.trades t
  SET irrf_descontado = a.share
  FROM tmp_pregao_trade_alloc a
  WHERE t.id = a.trade_id
    AND t.user_id = p_user_id;

  PERFORM set_config('app.recalculating_pregao', 'false', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.trades_recalculate_pregao_fiscal()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_date_key TEXT;
  v_old_date_key TEXT;
BEGIN
  IF coalesce(current_setting('app.recalculating_pregao', true), 'false') = 'true' THEN
    RETURN coalesce(NEW, OLD);
  END IF;

  IF TG_OP = 'DELETE' THEN
    v_user_id := OLD.user_id;
    v_date_key := public.trade_date_key(OLD.datetime_entrada);
    IF v_date_key IS NOT NULL THEN
      PERFORM public.recalculate_pregao_fiscal(v_user_id, v_date_key);
    END IF;
    RETURN OLD;
  END IF;

  v_user_id := NEW.user_id;
  v_date_key := public.trade_date_key(NEW.datetime_entrada);

  IF TG_OP = 'UPDATE' THEN
    v_old_date_key := public.trade_date_key(OLD.datetime_entrada);
    IF v_old_date_key IS NOT NULL AND v_old_date_key IS DISTINCT FROM v_date_key THEN
      PERFORM public.recalculate_pregao_fiscal(v_user_id, v_old_date_key);
    END IF;
  END IF;

  IF v_date_key IS NOT NULL THEN
    PERFORM public.recalculate_pregao_fiscal(v_user_id, v_date_key);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trades_recalculate_pregao_fiscal ON public.trades;
CREATE TRIGGER trades_recalculate_pregao_fiscal
  AFTER INSERT OR UPDATE OR DELETE ON public.trades
  FOR EACH ROW
  EXECUTE FUNCTION public.trades_recalculate_pregao_fiscal();

COMMENT ON FUNCTION public.recalculate_pregao_fiscal IS
  'Recalcula pregao_fiscal e rateia irrf_descontado nos day trades do dia (1% do líquido positivo).';
COMMENT ON FUNCTION public.handle_new_user IS
  'Cria/atualiza public.profiles quando um usuário se registra via Supabase Auth.';
