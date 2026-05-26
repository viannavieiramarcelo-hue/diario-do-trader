/** Retenção de contadores ATLAS (dias) — espelha purge_operational_data no Postgres. */
export const ATLAS_USAGE_RETENTION_DAYS = 90

/** TTL de signed URLs de mídia (segundos) — espelha mediaService.SIGNED_URL_TTL_SEC. */
export const TRADE_MEDIA_SIGNED_URL_TTL_SEC = 60 * 60

/**
 * Política de retenção exibida em Configurações (LGPD / transparência SaaS).
 * @type {Array<{ id: string, title: string, description: string }>}
 */
export const DATA_RETENTION_ITEMS = [
  {
    id: 'trades',
    title: 'Operações e diário',
    description:
      'Mantidos enquanto sua conta estiver ativa. Você pode excluir operações individualmente a qualquer momento.'
  },
  {
    id: 'fiscal',
    title: 'Dados fiscais (DARF e pregão)',
    description:
      'Mantidos enquanto sua conta estiver ativa, vinculados às suas operações para conferência tributária.'
  },
  {
    id: 'media',
    title: 'Imagens de trades',
    description:
      'Armazenadas no Supabase Storage e removidas quando você exclui a operação correspondente.'
  },
  {
    id: 'atlas_usage',
    title: 'Contadores do ATLAS',
    description: `Histórico agregado de uso apagado automaticamente após ${ATLAS_USAGE_RETENTION_DAYS} dias (métrica operacional, não o conteúdo do diário).`
  },
  {
    id: 'audit_log',
    title: 'Trilha de auditoria',
    description:
      'Registro de ações relevantes (operações, export/import, exclusão de conta) por 365 dias.'
  },
  {
    id: 'signed_urls',
    title: 'Links temporários de mídia',
    description: `URLs assinadas expiram em ${TRADE_MEDIA_SIGNED_URL_TTL_SEC / 60} minutos (acesso de leitura, não armazenamento permanente).`
  },
  {
    id: 'auth',
    title: 'Sessões de login',
    description: 'Gerenciadas pelo Supabase Auth conforme políticas de segurança da plataforma.'
  }
]

export const ACCOUNT_DELETION_NOTICE =
  'A exclusão remove permanentemente sua conta, todas as operações, dados fiscais, preferências e imagens. Exporte um backup JSON antes, se precisar guardar uma cópia.'
