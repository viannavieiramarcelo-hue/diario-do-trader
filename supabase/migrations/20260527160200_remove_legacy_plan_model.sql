-- Fase B.5 — remove modelo legado free/pro (profiles.plan, RPCs e feature flags)

-- ---------------------------------------------------------------------------
-- ATLAS quota (legado plataforma) — usa subscription_status em vez de plan
-- ---------------------------------------------------------------------------

-- Postgres não permite renomear parâmetros com CREATE OR REPLACE (42P13).
DROP FUNCTION IF EXISTS public.get_atlas_daily_limit(text, text);

CREATE OR REPLACE FUNCTION public.get_atlas_daily_limit(p_subscription_status TEXT, p_action TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF p_action NOT IN ('analyze', 'chat', 'report') THEN
    RETURN 0;
  END IF;

  IF lower(coalesce(p_subscription_status, 'expired')) IN ('active', 'past_due') THEN
    CASE p_action
      WHEN 'analyze' THEN RETURN 50;
      WHEN 'chat' THEN RETURN 100;
      WHEN 'report' THEN RETURN 10;
      ELSE RETURN 0;
    END CASE;
  END IF;

  IF lower(coalesce(p_subscription_status, 'expired')) = 'trialing' THEN
    CASE p_action
      WHEN 'analyze' THEN RETURN 5;
      WHEN 'chat' THEN RETURN 10;
      WHEN 'report' THEN RETURN 2;
      ELSE RETURN 0;
    END CASE;
  END IF;

  RETURN 0;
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
  v_status TEXT;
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

  SELECT subscription_status
  INTO v_status
  FROM public.profiles
  WHERE id = v_user_id;

  v_status := coalesce(v_status, 'expired');
  v_limit := public.get_atlas_daily_limit(v_status, p_action);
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
      'subscription_status', v_status,
      'usage_date', v_usage_date
    );
  END IF;

  UPDATE public.atlas_usage
  SET request_count = request_count + 1
  WHERE user_id = v_user_id
    AND action = p_action
    AND usage_date = v_usage_date
  RETURNING request_count INTO v_count;

  RETURN jsonb_build_object(
    'allowed', true,
    'limit', v_limit,
    'used', v_count,
    'remaining', GREATEST(v_limit - v_count, 0),
    'subscription_status', v_status,
    'usage_date', v_usage_date
  );
END;
$$;

COMMENT ON FUNCTION public.consume_atlas_quota IS
  'Incrementa uso diário do ATLAS (legado plataforma). Limites por subscription_status. BYOK não usa esta RPC.';

-- ---------------------------------------------------------------------------
-- get_my_access — remove campo legado plan
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_my_access()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_profile public.profiles;
  v_has_access BOOLEAN;
  v_reason TEXT;
  v_trial_days_remaining INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT *
  INTO v_profile
  FROM public.profiles
  WHERE id = v_user_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'has_access', false,
      'subscription_status', 'expired',
      'trial_ends_at', null,
      'current_period_ends_at', null,
      'trial_days_remaining', 0,
      'access_reason', 'none'
    );
  END IF;

  v_has_access := public._profile_has_app_access(
    v_profile.subscription_status,
    v_profile.trial_ends_at,
    v_profile.current_period_ends_at
  );

  v_reason := public._profile_access_reason(v_profile.subscription_status, v_has_access);

  IF v_profile.subscription_status = 'trialing' AND v_profile.trial_ends_at IS NOT NULL THEN
    v_trial_days_remaining := greatest(
      0,
      ceil(extract(epoch FROM (v_profile.trial_ends_at - now())) / 86400.0)::integer
    );
  ELSE
    v_trial_days_remaining := 0;
  END IF;

  RETURN jsonb_build_object(
    'has_access', v_has_access,
    'subscription_status', v_profile.subscription_status,
    'trial_ends_at', v_profile.trial_ends_at,
    'current_period_ends_at', v_profile.current_period_ends_at,
    'trial_days_remaining', v_trial_days_remaining,
    'access_reason', v_reason
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- Remove profiles.plan e artefatos free/pro
-- ---------------------------------------------------------------------------

DROP TRIGGER IF EXISTS profiles_guard_plan ON public.profiles;
DROP FUNCTION IF EXISTS public.profiles_guard_plan_column();

DROP FUNCTION IF EXISTS public.get_my_plan();
DROP FUNCTION IF EXISTS public.set_user_plan(UUID, TEXT);

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_plan_check;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS plan;

COMMENT ON TABLE public.profiles IS
  'Perfil SaaS — assinatura/trial em subscription_status; 1:1 com auth.users';

-- Audit: novos eventos só subscription.changed (plan.changed permanece no CHECK para histórico)
CREATE OR REPLACE FUNCTION public.log_system_audit_event(
  p_user_id UUID,
  p_action TEXT,
  p_entity_type TEXT DEFAULT NULL,
  p_entity_id TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'user_id obrigatório';
  END IF;

  IF p_action NOT IN ('account.deleted', 'subscription.changed') THEN
    RAISE EXCEPTION 'Invalid system audit action';
  END IF;

  RETURN public.audit_log_insert(
    p_user_id,
    NULL,
    p_action,
    p_entity_type,
    p_entity_id,
    coalesce(p_metadata, '{}'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.log_system_audit_event(UUID, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_system_audit_event(UUID, TEXT, TEXT, TEXT, JSONB) TO service_role;
