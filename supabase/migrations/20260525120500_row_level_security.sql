-- Fase 2.2 — Row Level Security (multi-tenant por auth.uid())
-- Aplique APÓS as migrations 20260525120000–20260525120400

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_own
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

CREATE POLICY profiles_update_own
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- INSERT: apenas trigger handle_new_user() (SECURITY DEFINER)
-- DELETE: cascade via auth.users

-- ---------------------------------------------------------------------------
-- user_preferences
-- ---------------------------------------------------------------------------
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_preferences_select_own
  ON public.user_preferences
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY user_preferences_insert_own
  ON public.user_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY user_preferences_update_own
  ON public.user_preferences
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY user_preferences_delete_own
  ON public.user_preferences
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- trades
-- ---------------------------------------------------------------------------
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;

CREATE POLICY trades_select_own
  ON public.trades
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY trades_insert_own
  ON public.trades
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY trades_update_own
  ON public.trades
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY trades_delete_own
  ON public.trades
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- darf_payments
-- ---------------------------------------------------------------------------
ALTER TABLE public.darf_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY darf_payments_select_own
  ON public.darf_payments
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY darf_payments_insert_own
  ON public.darf_payments
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY darf_payments_update_own
  ON public.darf_payments
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY darf_payments_delete_own
  ON public.darf_payments
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- pregao_fiscal
-- ---------------------------------------------------------------------------
ALTER TABLE public.pregao_fiscal ENABLE ROW LEVEL SECURITY;

CREATE POLICY pregao_fiscal_select_own
  ON public.pregao_fiscal
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY pregao_fiscal_insert_own
  ON public.pregao_fiscal
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY pregao_fiscal_update_own
  ON public.pregao_fiscal
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY pregao_fiscal_delete_own
  ON public.pregao_fiscal
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Grants mínimos (role authenticated usa anon key + JWT)
-- ---------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_preferences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trades TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.darf_payments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pregao_fiscal TO authenticated;
