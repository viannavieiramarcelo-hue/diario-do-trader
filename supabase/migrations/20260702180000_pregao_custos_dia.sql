-- Custos do pregão: total de custos operacionais do dia (nota de corretagem),
-- informado manualmente pelo usuário no Diário (chip "Custos", como o de IRRF).
-- O valor é rateado entre os trades do dia (proporcional aos contratos) em
-- trades.custo_operacional, preservando todos os cálculos existentes
-- (líquido, R-múltiplo, stats, IRPF e IRRF automático).

ALTER TABLE public.pregao_fiscal
  ADD COLUMN IF NOT EXISTS custos_dia NUMERIC(14, 2) NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.pregao_fiscal.custos_dia IS
  'Total de custos operacionais do pregão (nota de corretagem), rateado em trades.custo_operacional.';

-- Backfill: inicializa custos_dia com a soma dos custos já registrados por trade,
-- preservando os dados existentes (a soma do dia não muda).
INSERT INTO public.pregao_fiscal (user_id, date_key, custos_dia)
SELECT
  t.user_id,
  public.trade_date_key(t.datetime_entrada) AS date_key,
  round(coalesce(sum(t.custo_operacional), 0), 2) AS custos
FROM public.trades t
WHERE public.trade_date_key(t.datetime_entrada) IS NOT NULL
GROUP BY t.user_id, public.trade_date_key(t.datetime_entrada)
ON CONFLICT (user_id, date_key) DO UPDATE SET
  custos_dia = EXCLUDED.custos_dia,
  updated_at = now();

-- ---------------------------------------------------------------------------
-- Recálculo do pregão: agora também rateia custos_dia em trades.custo_operacional
-- (proporcional a qtd_contratos) ANTES de calcular líquido fiscal e IRRF.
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
  v_custos_dia NUMERIC(14, 2) := 0;
  v_trade_count INTEGER := 0;
  v_weight_sum NUMERIC := 0;
  v_cost_index INTEGER := 0;
  v_cost_assigned NUMERIC(14, 2) := 0;
  v_cost_share NUMERIC(14, 2) := 0;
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

  SELECT pf.irrf_manual_override, pf.irrf_retido, pf.custos_dia
  INTO v_manual, v_manual_irrf, v_custos_dia
  FROM public.pregao_fiscal pf
  WHERE pf.user_id = p_user_id
    AND pf.date_key = p_date_key;

  v_manual := coalesce(v_manual, false);
  v_custos_dia := coalesce(v_custos_dia, 0);

  -- -------------------------------------------------------------------------
  -- 1) Rateio dos custos do dia em trades.custo_operacional
  --    (proporcional à quantidade de contratos; último trade recebe o resto)
  -- -------------------------------------------------------------------------
  CREATE TEMP TABLE IF NOT EXISTS tmp_pregao_cost_alloc (
    trade_id UUID PRIMARY KEY,
    weight NUMERIC NOT NULL DEFAULT 0,
    share NUMERIC(14, 2) NOT NULL DEFAULT 0
  ) ON COMMIT DROP;

  TRUNCATE tmp_pregao_cost_alloc;

  INSERT INTO tmp_pregao_cost_alloc (trade_id, weight)
  SELECT t.id, greatest(coalesce(t.qtd_contratos, 0), 0)
  FROM public.trades t
  WHERE t.user_id = p_user_id
    AND public.trade_date_key(t.datetime_entrada) = p_date_key;

  SELECT count(*), coalesce(sum(weight), 0)
  INTO v_trade_count, v_weight_sum
  FROM tmp_pregao_cost_alloc;

  IF v_trade_count > 0 THEN
    IF v_weight_sum <= 0 THEN
      -- Sem quantidades válidas: rateio igualitário
      UPDATE tmp_pregao_cost_alloc SET weight = 1;
      v_weight_sum := v_trade_count;
    END IF;

    v_cost_index := 0;
    v_cost_assigned := 0;

    FOR r IN
      SELECT trade_id, weight
      FROM tmp_pregao_cost_alloc
      ORDER BY trade_id
    LOOP
      v_cost_index := v_cost_index + 1;
      IF v_cost_index = v_trade_count THEN
        v_cost_share := round(greatest(0, v_custos_dia - v_cost_assigned), 2);
      ELSE
        v_cost_share := round((v_custos_dia * r.weight) / v_weight_sum, 2);
        v_cost_assigned := round(v_cost_assigned + v_cost_share, 2);
      END IF;

      UPDATE tmp_pregao_cost_alloc
      SET share = v_cost_share
      WHERE trade_id = r.trade_id;
    END LOOP;

    UPDATE public.trades t
    SET custo_operacional = a.share
    FROM tmp_pregao_cost_alloc a
    WHERE t.id = a.trade_id
      AND t.user_id = p_user_id
      AND t.custo_operacional IS DISTINCT FROM a.share;
  END IF;

  -- -------------------------------------------------------------------------
  -- 2) Líquido fiscal do dia (já com os custos rateados) + IRRF
  -- -------------------------------------------------------------------------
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
    irrf_manual_override,
    custos_dia
  )
  VALUES (p_user_id, p_date_key, v_irrf_dia, v_liquido_dia, v_manual, v_custos_dia)
  ON CONFLICT (user_id, date_key) DO UPDATE SET
    liquido_fiscal_dia = EXCLUDED.liquido_fiscal_dia,
    irrf_retido = CASE
      WHEN public.pregao_fiscal.irrf_manual_override THEN public.pregao_fiscal.irrf_retido
      ELSE EXCLUDED.irrf_retido
    END,
    updated_at = now();

  -- -------------------------------------------------------------------------
  -- 3) Rateio do IRRF do dia em trades.irrf_descontado (inalterado)
  -- -------------------------------------------------------------------------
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

COMMENT ON FUNCTION public.recalculate_pregao_fiscal IS
  'Rateia custos_dia em trades.custo_operacional, recalcula pregao_fiscal e rateia irrf_descontado nos day trades do dia (1% do líquido positivo).';
