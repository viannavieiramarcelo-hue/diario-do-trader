-- RPC seguro para recálculo de pregão fiscal (usa auth.uid()).

CREATE OR REPLACE FUNCTION public.recalculate_pregao_fiscal_for_date(p_date_key TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  PERFORM public.recalculate_pregao_fiscal(auth.uid(), p_date_key);
END;
$$;

REVOKE ALL ON FUNCTION public.recalculate_pregao_fiscal_for_date(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recalculate_pregao_fiscal_for_date(TEXT) TO authenticated;

COMMENT ON FUNCTION public.recalculate_pregao_fiscal_for_date IS
  'Recalcula pregao_fiscal e rateia irrf_descontado para o usuário autenticado e a data informada.';
