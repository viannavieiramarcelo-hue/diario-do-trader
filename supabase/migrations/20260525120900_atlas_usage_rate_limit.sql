-- Fase 9.1 — contadores diários do ATLAS (timezone America/Sao_Paulo) por plano SaaS

CREATE TABLE public.atlas_usage (
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('analyze', 'chat', 'report')),
  usage_date DATE NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  PRIMARY KEY (user_id, action, usage_date)
);

COMMENT ON TABLE public.atlas_usage IS
  'Uso diário do ATLAS por ação (analyze/chat/report), reset à meia-noite em America/Sao_Paulo.';

CREATE OR REPLACE FUNCTION public.get_atlas_daily_limit(p_plan TEXT, p_action TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF p_action NOT IN ('analyze', 'chat', 'report') THEN
    RETURN 0;
  END IF;

  IF lower(coalesce(p_plan, 'free')) = 'pro' THEN
    CASE p_action
      WHEN 'analyze' THEN RETURN 50;
      WHEN 'chat' THEN RETURN 100;
      WHEN 'report' THEN RETURN 10;
      ELSE RETURN 0;
    END CASE;
  END IF;

  CASE p_action
    WHEN 'analyze' THEN RETURN 5;
    WHEN 'chat' THEN RETURN 10;
    WHEN 'report' THEN RETURN 2;
    ELSE RETURN 0;
  END CASE;
END;
$$;

CREATE OR REPLACE FUNCTION public.consume_atlas_quota(p_action TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_plan TEXT;
  v_limit INTEGER;
  v_usage_date DATE;
  v_count INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_action NOT IN ('analyze', 'chat', 'report') THEN
    RAISE EXCEPTION 'Invalid ATLAS action';
  END IF;

  SELECT plan INTO v_plan
  FROM public.profiles
  WHERE id = v_user_id;

  v_plan := coalesce(v_plan, 'free');
  v_limit := public.get_atlas_daily_limit(v_plan, p_action);
  v_usage_date := (now() AT TIME ZONE 'America/Sao_Paulo')::DATE;

  INSERT INTO public.atlas_usage (user_id, action, usage_date, request_count)
  VALUES (v_user_id, p_action, v_usage_date, 0)
  ON CONFLICT (user_id, action, usage_date) DO NOTHING;

  SELECT request_count
  INTO v_count
  FROM public.atlas_usage
  WHERE user_id = v_user_id
    AND action = p_action
    AND usage_date = v_usage_date
  FOR UPDATE;

  IF v_count >= v_limit THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'limit', v_limit,
      'used', v_count,
      'remaining', 0,
      'plan', v_plan,
      'usage_date', v_usage_date
    );
  END IF;

  UPDATE public.atlas_usage
  SET request_count = v_count + 1
  WHERE user_id = v_user_id
    AND action = p_action
    AND usage_date = v_usage_date
  RETURNING request_count INTO v_count;

  RETURN jsonb_build_object(
    'allowed', true,
    'limit', v_limit,
    'used', v_count,
    'remaining', GREATEST(v_limit - v_count, 0),
    'plan', v_plan,
    'usage_date', v_usage_date
  );
END;
$$;

ALTER TABLE public.atlas_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY atlas_usage_select_own
  ON public.atlas_usage
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON FUNCTION public.consume_atlas_quota(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_atlas_quota(TEXT) TO authenticated;

GRANT SELECT ON public.atlas_usage TO authenticated;

COMMENT ON FUNCTION public.consume_atlas_quota IS
  'Incrementa uso diário do ATLAS (chave da plataforma) com limite por profiles.plan.';
