-- Fase 9.3 — política de retenção de dados (operacional + documentação)

CREATE OR REPLACE FUNCTION public.purge_operational_data(
  p_atlas_usage_retention_days INTEGER DEFAULT 90
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cutoff DATE;
  v_atlas_deleted INTEGER;
BEGIN
  IF p_atlas_usage_retention_days IS NULL OR p_atlas_usage_retention_days < 30 THEN
    RAISE EXCEPTION 'Retenção mínima de atlas_usage é 30 dias';
  END IF;

  v_cutoff := (now() AT TIME ZONE 'America/Sao_Paulo')::DATE - p_atlas_usage_retention_days;

  DELETE FROM public.atlas_usage
  WHERE usage_date < v_cutoff;

  GET DIAGNOSTICS v_atlas_deleted = ROW_COUNT;

  RETURN jsonb_build_object(
    'atlas_usage_deleted', v_atlas_deleted,
    'cutoff_date', v_cutoff,
    'retention_days', p_atlas_usage_retention_days
  );
END;
$$;

REVOKE ALL ON FUNCTION public.purge_operational_data(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purge_operational_data(INTEGER) TO service_role;

COMMENT ON FUNCTION public.purge_operational_data IS
  'Remove atlas_usage antigo (padrão 90 dias). Agendar via pg_cron no projeto Supabase (ex.: semanal).';

-- Documentação consultável no SQL Editor / integrações
CREATE OR REPLACE VIEW public.data_retention_policy AS
SELECT *
FROM (
  VALUES
    ('trades', 'Operações e diário', 'Enquanto a conta estiver ativa'),
    ('fiscal', 'Dados fiscais', 'Enquanto a conta estiver ativa'),
    ('trade_media', 'Imagens de trades', 'Enquanto a operação existir; removidas ao excluir o trade'),
    ('atlas_usage', 'Contadores ATLAS', '90 dias (métrica operacional)'),
    ('auth_sessions', 'Sessões Supabase Auth', 'Conforme política do Supabase Auth')
) AS t(category, label, retention);

COMMENT ON VIEW public.data_retention_policy IS
  'Resumo da política de retenção — espelha src/shared/dataRetentionPolicy.js';

GRANT SELECT ON public.data_retention_policy TO authenticated;
