-- Fase 9.4 — modelo de planos (profiles.plan) + guardas e RPC admin

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_plan_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_plan_check
  CHECK (plan IN ('free', 'pro'));

COMMENT ON COLUMN public.profiles.plan IS
  'Plano SaaS: free (padrão) ou pro. Alteração apenas via service_role (billing/admin).';

CREATE OR REPLACE FUNCTION public.profiles_guard_plan_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE'
    AND NEW.plan IS DISTINCT FROM OLD.plan
    AND auth.uid() IS NOT NULL
    AND auth.uid() = OLD.id THEN
    RAISE EXCEPTION 'Alteração de plano não permitida pelo usuário.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_plan ON public.profiles;
CREATE TRIGGER profiles_guard_plan
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_guard_plan_column();

CREATE OR REPLACE FUNCTION public.set_user_plan(p_user_id UUID, p_plan TEXT)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan TEXT;
  v_profile public.profiles;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'user_id obrigatório';
  END IF;

  v_plan := lower(trim(coalesce(p_plan, '')));
  IF v_plan NOT IN ('free', 'pro') THEN
    RAISE EXCEPTION 'Plano inválido: %', p_plan;
  END IF;

  UPDATE public.profiles
  SET plan = v_plan
  WHERE id = p_user_id
  RETURNING * INTO v_profile;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil não encontrado';
  END IF;

  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.set_user_plan(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_user_plan(UUID, TEXT) TO service_role;

COMMENT ON FUNCTION public.set_user_plan IS
  'Atualiza profiles.plan (webhook de billing / admin). Uso restrito a service_role.';

CREATE OR REPLACE FUNCTION public.get_my_plan()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (SELECT plan FROM public.profiles WHERE id = auth.uid()),
    'free'
  );
$$;

REVOKE ALL ON FUNCTION public.get_my_plan() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_plan() TO authenticated;

COMMENT ON FUNCTION public.get_my_plan IS
  'Retorna profiles.plan do usuário autenticado (fallback free).';
