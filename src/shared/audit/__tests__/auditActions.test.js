import {
  AUDIT_ACTIONS,
  AUDIT_LOG_RETENTION_DAYS,
  formatAuditTimestamp,
  getAuditActionLabel,
  summarizeAuditMetadata
} from '@shared/audit/auditActions.js'

describe('auditActions', () => {
  it('rotula ações conhecidas em português', () => {
    expect(getAuditActionLabel(AUDIT_ACTIONS.TRADE_CREATED)).toBe('Operação criada')
    expect(getAuditActionLabel(AUDIT_ACTIONS.ACCOUNT_DELETED)).toBe('Conta excluída')
  })

  it('resume metadados para exibição', () => {
    expect(
      summarizeAuditMetadata({ ativo: 'WINJ26', inserted: 12, subscription_status: 'active' })
    ).toContain('WINJ26')
    expect(
      summarizeAuditMetadata({ ativo: 'WINJ26', inserted: 12, subscription_status: 'active' })
    ).toContain('12 importadas')
    expect(summarizeAuditMetadata({ inserted: 48, failed: 2, source: 'profit_csv' })).toContain(
      '2 falharam'
    )
    expect(summarizeAuditMetadata({ plan: 'pro' })).toContain('plano pro')
  })

  it('formata timestamps em pt-BR', () => {
    const formatted = formatAuditTimestamp('2026-05-25T15:30:00.000Z')
    expect(formatted).toMatch(/2026/)
  })

  it('define retenção padrão de 365 dias', () => {
    expect(AUDIT_LOG_RETENTION_DAYS).toBe(365)
  })
})
