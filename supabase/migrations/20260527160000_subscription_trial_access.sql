-- Fase B.1 — trial 7 dias + assinatura única (campos em profiles + RPC get_my_access)

-- ---------------------------------------------------------------------------
-- Colunas de assinatura (plan free/pro permanece legado até Fase B posterior)
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_status TEXT,
  ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS current_period_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS billing_customer_id TEXT;

COMMENT ON COLUMN public.profiles.subscription_status IS
  'trialing | active | past_due | canceled | expired — alteração apenas via service_role / billing.';

COMMENT ON COLUMN public.profiles.trial_ends_at IS
  'Fim do trial gratuito de 7 dias (acesso completo). Definido no signup.';

COMMENT ON COLUMN public.profiles.current_period_ends_at IS
  'Fim do período pago atual (Stripe). NULL = sem data de expiração explícita.';

COMMENT ON COLUMN public.profiles.billing_customer_id IS
  'ID do cliente no provedor de pagamento (ex.: Stripe). Reservado para Fase E.';

-- Backfill contas existentes antes de NOT NULL / CHECK
UPDATE public.profiles
SET
  trial_ends_at = COALESCE(trial_ends_at, created_at + interval '7 days'),
  subscription_status = COALESCE(
    subscription_status,
    CASE
      WHEN plan = 'pro' THEN 'active'
      WHEN created_at + interval '7 days' > now() THEN 'trialing'
      ELSE 'expired'
    END
  )
WHERE trial_ends_at IS NULL
   OR subscription_status IS NULL;

ALTER TABLE public.profiles
  ALTER COLUMN subscription_status SET DEFAULT 'trialing',
  ALTER COLUMN subscription_status SET NOT NULL,
  ALTER COLUMN trial_ends_at SET DEFAULT (now() + interval '7 days'),
  ALTER COLUMN trial_ends_at SET NOT NULL;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_subscription_status_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_subscription_status_check
  CHECK (subscription_status IN ('trialing', 'active', 'past_due', 'canceled', 'expired'));

-- ---------------------------------------------------------------------------
-- Lógica de acesso (trial ou assinatura ativa)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public._profile_has_app_access(
  p_status TEXT,
  p_trial_ends_at TIMESTAMPTZ,
  p_period_ends_at TIMESTAMPTZ
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  IF p_status = 'trialing' THEN
    RETURN p_trial_ends_at IS NOT NULL AND p_trial_ends_at > now();
  END IF;

  IF p_status IN ('active', 'past_due') THEN
    RETURN p_period_ends_at IS NULL OR p_period_ends_at > now();
  END IF;

  IF p_status = 'canceled' THEN
    RETURN p_period_ends_at IS NOT NULL AND p_period_ends_at > now();
  END IF;

  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public._profile_has_app_access(TEXT, TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC;

COMMENT ON FUNCTION public._profile_has_app_access IS
  'Calcula se o perfil tem acesso ao app (trial vigente ou assinatura válida).';

CREATE OR REPLACE FUNCTION public._profile_access_reason(
  p_status TEXT,
  p_has_access BOOLEAN
)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  IF NOT p_has_access THEN
    RETURN 'none';
  END IF;

  IF p_status = 'trialing' THEN
    RETURN 'trial';
  END IF;

  IF p_status IN ('active', 'past_due', 'canceled') THEN
    RETURN 'subscription';
  END IF;

  RETURN 'none';
END;
$$;

REVOKE ALL ON FUNCTION public._profile_access_reason(TEXT, BOOLEAN) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.has_active_app_access()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (
      SELECT public._profile_has_app_access(
        p.subscription_status,
        p.trial_ends_at,
        p.current_period_ends_at
      )
      FROM public.profiles p
      WHERE p.id = auth.uid()
    ),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.has_active_app_access() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_active_app_access() TO authenticated;

COMMENT ON FUNCTION public.has_active_app_access IS
  'Retorna true se auth.uid() tem acesso ao app (trial ou assinatura). Usado em RLS (Fase B.2).';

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
      'access_reason', 'none',
      'plan', 'free'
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
    'access_reason', v_reason,
    'plan', coalesce(v_profile.plan, 'free')
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_access() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_access() TO authenticated;

COMMENT ON FUNCTION public.get_my_access IS
  'Snapshot de acesso do usuário autenticado (trial 7d ou assinatura). plan é legado.';

-- ---------------------------------------------------------------------------
-- Signup: trial de 7 dias automático
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    subscription_status,
    trial_ends_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    'trialing',
    now() + interval '7 days'
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;

  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- Impede usuário de alterar campos de assinatura
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.profiles_guard_subscription_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE'
    AND auth.uid() IS NOT NULL
    AND auth.uid() = OLD.id
    AND (
      NEW.subscription_status IS DISTINCT FROM OLD.subscription_status
      OR NEW.trial_ends_at IS DISTINCT FROM OLD.trial_ends_at
      OR NEW.current_period_ends_at IS DISTINCT FROM OLD.current_period_ends_at
      OR NEW.billing_customer_id IS DISTINCT FROM OLD.billing_customer_id
    ) THEN
    RAISE EXCEPTION 'Alteração de assinatura não permitida pelo usuário.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_subscription ON public.profiles;
CREATE TRIGGER profiles_guard_subscription
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_guard_subscription_columns();

-- ---------------------------------------------------------------------------
-- Admin / billing (service_role) — preparação para Stripe (Fase E)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_user_subscription(
  p_user_id UUID,
  p_status TEXT,
  p_current_period_ends_at TIMESTAMPTZ DEFAULT NULL,
  p_billing_customer_id TEXT DEFAULT NULL
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status TEXT;
  v_profile public.profiles;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'user_id obrigatório';
  END IF;

  v_status := lower(trim(coalesce(p_status, '')));
  IF v_status NOT IN ('trialing', 'active', 'past_due', 'canceled', 'expired') THEN
    RAISE EXCEPTION 'Status de assinatura inválido: %', p_status;
  END IF;

  UPDATE public.profiles
  SET
    subscription_status = v_status,
    current_period_ends_at = p_current_period_ends_at,
    billing_customer_id = coalesce(p_billing_customer_id, billing_customer_id)
  WHERE id = p_user_id
  RETURNING * INTO v_profile;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil não encontrado';
  END IF;

  PERFORM public.log_system_audit_event(
    p_user_id,
    'subscription.changed',
    'profile',
    p_user_id::text,
    jsonb_build_object(
      'subscription_status', v_status,
      'current_period_ends_at', p_current_period_ends_at,
      'billing_customer_id', p_billing_customer_id
    )
  );

  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.set_user_subscription(UUID, TEXT, TIMESTAMPTZ, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_user_subscription(UUID, TEXT, TIMESTAMPTZ, TEXT) TO service_role;

COMMENT ON FUNCTION public.set_user_subscription IS
  'Atualiza assinatura (webhook Stripe / admin). Uso restrito a service_role.';

-- Estende audit_log para subscription.changed
ALTER TABLE public.audit_log
  DROP CONSTRAINT IF EXISTS audit_log_action_check;

ALTER TABLE public.audit_log
  ADD CONSTRAINT audit_log_action_check
  CHECK (
    action IN (
      'trade.created',
      'trade.updated',
      'trade.deleted',
      'data.exported',
      'data.imported',
      'account.deleted',
      'plan.changed',
      'subscription.changed'
    )
  );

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

  IF p_action NOT IN ('account.deleted', 'plan.changed', 'subscription.changed') THEN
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
