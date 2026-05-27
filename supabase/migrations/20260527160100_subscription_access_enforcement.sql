-- Fase B.2 — enforcement server-side: RLS + RPCs exigem has_active_app_access()

-- ---------------------------------------------------------------------------
-- user_preferences
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS user_preferences_select_own ON public.user_preferences;
DROP POLICY IF EXISTS user_preferences_insert_own ON public.user_preferences;
DROP POLICY IF EXISTS user_preferences_update_own ON public.user_preferences;
DROP POLICY IF EXISTS user_preferences_delete_own ON public.user_preferences;

CREATE POLICY user_preferences_select_own
  ON public.user_preferences
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY user_preferences_insert_own
  ON public.user_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY user_preferences_update_own
  ON public.user_preferences
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY user_preferences_delete_own
  ON public.user_preferences
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

-- ---------------------------------------------------------------------------
-- trades
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS trades_select_own ON public.trades;
DROP POLICY IF EXISTS trades_insert_own ON public.trades;
DROP POLICY IF EXISTS trades_update_own ON public.trades;
DROP POLICY IF EXISTS trades_delete_own ON public.trades;

CREATE POLICY trades_select_own
  ON public.trades
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY trades_insert_own
  ON public.trades
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY trades_update_own
  ON public.trades
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY trades_delete_own
  ON public.trades
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

-- ---------------------------------------------------------------------------
-- darf_payments
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS darf_payments_select_own ON public.darf_payments;
DROP POLICY IF EXISTS darf_payments_insert_own ON public.darf_payments;
DROP POLICY IF EXISTS darf_payments_update_own ON public.darf_payments;
DROP POLICY IF EXISTS darf_payments_delete_own ON public.darf_payments;

CREATE POLICY darf_payments_select_own
  ON public.darf_payments
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY darf_payments_insert_own
  ON public.darf_payments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY darf_payments_update_own
  ON public.darf_payments
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY darf_payments_delete_own
  ON public.darf_payments
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

-- ---------------------------------------------------------------------------
-- pregao_fiscal
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS pregao_fiscal_select_own ON public.pregao_fiscal;
DROP POLICY IF EXISTS pregao_fiscal_insert_own ON public.pregao_fiscal;
DROP POLICY IF EXISTS pregao_fiscal_update_own ON public.pregao_fiscal;
DROP POLICY IF EXISTS pregao_fiscal_delete_own ON public.pregao_fiscal;

CREATE POLICY pregao_fiscal_select_own
  ON public.pregao_fiscal
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY pregao_fiscal_insert_own
  ON public.pregao_fiscal
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY pregao_fiscal_update_own
  ON public.pregao_fiscal
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY pregao_fiscal_delete_own
  ON public.pregao_fiscal
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

-- ---------------------------------------------------------------------------
-- audit_log (leitura)
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS audit_log_select_own ON public.audit_log;

CREATE POLICY audit_log_select_own
  ON public.audit_log
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

-- ---------------------------------------------------------------------------
-- storage.objects — trade-media
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS trade_media_select_own ON storage.objects;
DROP POLICY IF EXISTS trade_media_insert_own ON storage.objects;
DROP POLICY IF EXISTS trade_media_update_own ON storage.objects;
DROP POLICY IF EXISTS trade_media_delete_own ON storage.objects;

CREATE POLICY trade_media_select_own
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
    AND public.has_active_app_access()
  );

CREATE POLICY trade_media_insert_own
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
    AND public.has_active_app_access()
  );

CREATE POLICY trade_media_update_own
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
    AND public.has_active_app_access()
  )
  WITH CHECK (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
    AND public.has_active_app_access()
  );

CREATE POLICY trade_media_delete_own
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
    AND public.has_active_app_access()
  );

-- ---------------------------------------------------------------------------
-- RPCs mutáveis — bloqueio quando assinatura/trial expirados
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.assert_active_app_access()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_active_app_access() THEN
    RAISE EXCEPTION 'Assinatura ou trial expirado. Renove o acesso para continuar.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.assert_active_app_access() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.assert_active_app_access() TO authenticated;

COMMENT ON FUNCTION public.assert_active_app_access IS
  'Falha se auth.uid() não tem trial/assinatura ativa. Usado em RPCs mutáveis.';

CREATE OR REPLACE FUNCTION public.set_my_gemini_api_key(p_api_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_cipher BYTEA;
BEGIN
  PERFORM public.assert_active_app_access();

  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  v_cipher := public._atlas_encrypt_gemini_key(p_api_key);

  INSERT INTO public.user_atlas_credentials (user_id, gemini_api_key_enc)
  VALUES (v_user_id, v_cipher)
  ON CONFLICT (user_id) DO UPDATE
    SET gemini_api_key_enc = EXCLUDED.gemini_api_key_enc,
        updated_at = now();

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.clear_my_gemini_api_key()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  PERFORM public.assert_active_app_access();

  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM public.user_atlas_credentials
  WHERE user_id = v_user_id;

  RETURN true;
END;
$$;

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
  PERFORM public.assert_active_app_access();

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

-- profiles: SELECT/UPDATE permanecem sem gate (get_my_access, paywall em Configurações)
