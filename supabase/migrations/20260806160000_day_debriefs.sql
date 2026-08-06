-- Debrief qualitativo do dia (O(1)): nota única por pregão, separada do fiscal.

CREATE TABLE public.day_debriefs (
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  nota_dia TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, date_key),
  CONSTRAINT day_debriefs_date_key_format CHECK (date_key ~ '^\d{4}-\d{2}-\d{2}$'),
  CONSTRAINT day_debriefs_nota_max_len CHECK (char_length(nota_dia) <= 8000)
);

CREATE TRIGGER day_debriefs_set_updated_at
  BEFORE UPDATE ON public.day_debriefs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

COMMENT ON TABLE public.day_debriefs IS
  'Debrief qualitativo do pregão (nota do dia). Independente de pregao_fiscal.';
COMMENT ON COLUMN public.day_debriefs.nota_dia IS
  'Texto livre do fechamento do dia (até 8000 caracteres).';

ALTER TABLE public.day_debriefs ENABLE ROW LEVEL SECURITY;

CREATE POLICY day_debriefs_select_own
  ON public.day_debriefs
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY day_debriefs_insert_own
  ON public.day_debriefs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

CREATE POLICY day_debriefs_update_own
  ON public.day_debriefs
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

CREATE POLICY day_debriefs_delete_own
  ON public.day_debriefs
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND public.has_active_app_access()
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.day_debriefs TO authenticated;
