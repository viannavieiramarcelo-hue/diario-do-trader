-- Fase 9.5 — audit log para compliance (LGPD / rastreabilidade)

CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  actor_id UUID,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT audit_log_action_check CHECK (
    action IN (
      'trade.created',
      'trade.updated',
      'trade.deleted',
      'data.exported',
      'data.imported',
      'account.deleted',
      'plan.changed'
    )
  )
);

CREATE INDEX audit_log_user_created_idx
  ON public.audit_log (user_id, created_at DESC);

COMMENT ON TABLE public.audit_log IS
  'Trilha de auditoria por usuário — retenção padrão 365 dias (purge_audit_log).';

CREATE OR REPLACE FUNCTION public.audit_log_insert(
  p_user_id UUID,
  p_actor_id UUID,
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
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO public.audit_log (user_id, actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_user_id,
    p_actor_id,
    p_action,
    p_entity_type,
    p_entity_id,
    coalesce(p_metadata, '{}'::jsonb)
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.audit_log_insert(UUID, UUID, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.log_audit_event(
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
DECLARE
  v_user_id UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_action NOT IN ('data.exported', 'data.imported') THEN
    RAISE EXCEPTION 'Invalid audit action';
  END IF;

  RETURN public.audit_log_insert(
    v_user_id,
    v_user_id,
    p_action,
    p_entity_type,
    p_entity_id,
    p_metadata
  );
END;
$$;

REVOKE ALL ON FUNCTION public.log_audit_event(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_audit_event(TEXT, TEXT, TEXT, JSONB) TO authenticated;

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

  IF p_action NOT IN ('account.deleted', 'plan.changed') THEN
    RAISE EXCEPTION 'Invalid system audit action';
  END IF;

  RETURN public.audit_log_insert(
    p_user_id,
    NULL,
    p_action,
    p_entity_type,
    p_entity_id,
    p_metadata
  );
END;
$$;

REVOKE ALL ON FUNCTION public.log_system_audit_event(UUID, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_system_audit_event(UUID, TEXT, TEXT, TEXT, JSONB) TO service_role;

CREATE OR REPLACE FUNCTION public.get_my_audit_log(p_limit INTEGER DEFAULT 50)
RETURNS SETOF public.audit_log
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_limit INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  v_limit := greatest(1, least(coalesce(p_limit, 50), 100));

  RETURN QUERY
  SELECT *
  FROM public.audit_log
  WHERE user_id = v_user_id
  ORDER BY created_at DESC
  LIMIT v_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_audit_log(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_audit_log(INTEGER) TO authenticated;

CREATE OR REPLACE FUNCTION public.audit_trades_row()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action TEXT;
  v_user_id UUID;
  v_entity_id TEXT;
  v_metadata JSONB;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'trade.created';
    v_user_id := NEW.user_id;
    v_entity_id := NEW.id::text;
    v_metadata := jsonb_build_object('ativo', NEW.ativo);
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'trade.updated';
    v_user_id := NEW.user_id;
    v_entity_id := NEW.id::text;
    v_metadata := jsonb_build_object('ativo', NEW.ativo);
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'trade.deleted';
    v_user_id := OLD.user_id;
    v_entity_id := OLD.id::text;
    v_metadata := jsonb_build_object('ativo', OLD.ativo);
  ELSE
    RETURN NULL;
  END IF;

  PERFORM public.audit_log_insert(
    v_user_id,
    v_user_id,
    v_action,
    'trade',
    v_entity_id,
    v_metadata
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_trades_row ON public.trades;
CREATE TRIGGER audit_trades_row
  AFTER INSERT OR UPDATE OR DELETE ON public.trades
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_trades_row();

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

  PERFORM public.log_system_audit_event(
    p_user_id,
    'plan.changed',
    'profile',
    p_user_id::text,
    jsonb_build_object('plan', v_plan)
  );

  RETURN v_profile;
END;
$$;

CREATE OR REPLACE FUNCTION public.purge_audit_log(p_retention_days INTEGER DEFAULT 365)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER;
  v_cutoff TIMESTAMPTZ;
BEGIN
  IF p_retention_days IS NULL OR p_retention_days < 90 THEN
    RAISE EXCEPTION 'Retenção mínima de audit_log é 90 dias';
  END IF;

  v_cutoff := now() - make_interval(days => p_retention_days);

  DELETE FROM public.audit_log
  WHERE created_at < v_cutoff;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;

  RETURN jsonb_build_object(
    'audit_log_deleted', v_deleted,
    'cutoff_at', v_cutoff,
    'retention_days', p_retention_days
  );
END;
$$;

REVOKE ALL ON FUNCTION public.purge_audit_log(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purge_audit_log(INTEGER) TO service_role;

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_log_select_own
  ON public.audit_log
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

GRANT SELECT ON public.audit_log TO authenticated;

CREATE OR REPLACE VIEW public.data_retention_policy AS
SELECT *
FROM (
  VALUES
    ('trades', 'Operações e diário', 'Enquanto a conta estiver ativa'),
    ('fiscal', 'Dados fiscais', 'Enquanto a conta estiver ativa'),
    ('trade_media', 'Imagens de trades', 'Enquanto a operação existir; removidas ao excluir o trade'),
    ('atlas_usage', 'Contadores ATLAS', '90 dias (métrica operacional)'),
    ('audit_log', 'Trilha de auditoria', '365 dias'),
    ('auth_sessions', 'Sessões Supabase Auth', 'Conforme política do Supabase Auth')
) AS t(category, label, retention);

COMMENT ON FUNCTION public.log_audit_event IS
  'Registra eventos iniciados pelo cliente (export/import).';

COMMENT ON FUNCTION public.get_my_audit_log IS
  'Lista eventos de auditoria do usuário autenticado (até 100).';

COMMENT ON FUNCTION public.purge_audit_log IS
  'Remove audit_log antigo (padrão 365 dias). Agendar via pg_cron / service_role.';
