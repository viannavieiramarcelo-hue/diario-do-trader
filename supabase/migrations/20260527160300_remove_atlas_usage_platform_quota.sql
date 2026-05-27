-- Fase D.1 — remove cota ATLAS da plataforma (BYOK-only; cota = Google do usuário)

DROP FUNCTION IF EXISTS public.consume_atlas_quota(TEXT);
DROP FUNCTION IF EXISTS public.get_atlas_daily_limit(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.purge_operational_data(INTEGER);

DROP POLICY IF EXISTS atlas_usage_select_own ON public.atlas_usage;
DROP TABLE IF EXISTS public.atlas_usage;

CREATE OR REPLACE VIEW public.data_retention_policy AS
SELECT *
FROM (
  VALUES
    ('trades', 'Operações e diário', 'Enquanto a conta estiver ativa'),
    ('fiscal', 'Dados fiscais', 'Enquanto a conta estiver ativa'),
    ('trade_media', 'Imagens de trades', 'Enquanto a operação existir; removidas ao excluir o trade'),
    ('audit_log', 'Trilha de auditoria', '365 dias'),
    ('auth_sessions', 'Sessões Supabase Auth', 'Conforme política do Supabase Auth')
) AS t(category, label, retention);

COMMENT ON VIEW public.data_retention_policy IS
  'Resumo da política de retenção — espelha src/shared/dataRetentionPolicy.js';

GRANT SELECT ON public.data_retention_policy TO authenticated;
