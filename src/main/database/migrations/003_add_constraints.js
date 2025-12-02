/**
 * Migration 003: Constraints e Validações
 *
 * Adiciona constraints de integridade e validação no banco de dados:
 * - Check constraints para valores válidos
 * - Triggers para atualizar updated_at automaticamente
 * - Validações de valores numéricos
 *
 * @migration
 * @version 3
 */

export default {
  version: 3,
  name: 'add_constraints_and_triggers',

  up: `
    -- Trigger para atualizar updated_at automaticamente
    CREATE TRIGGER IF NOT EXISTS update_trades_timestamp 
    AFTER UPDATE ON trades
    FOR EACH ROW
    BEGIN
      UPDATE trades SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;
    
    -- Trigger para validar tipo_operacao
    CREATE TRIGGER IF NOT EXISTS validate_tipo_operacao
    BEFORE INSERT ON trades
    FOR EACH ROW
    WHEN NEW.tipo_operacao NOT IN ('Compra', 'Venda')
    BEGIN
      SELECT RAISE(ABORT, 'tipo_operacao deve ser "Compra" ou "Venda"');
    END;
    
    -- Trigger para validar valores numéricos positivos
    CREATE TRIGGER IF NOT EXISTS validate_positive_values
    BEFORE INSERT ON trades
    FOR EACH ROW
    WHEN NEW.valor_tick <= 0 OR NEW.qtd_contratos <= 0 OR NEW.preco_entrada <= 0
    BEGIN
      SELECT RAISE(ABORT, 'Valores numéricos devem ser maiores que zero');
    END;
    
    -- Trigger para validar datas
    CREATE TRIGGER IF NOT EXISTS validate_dates
    BEFORE INSERT ON trades
    FOR EACH ROW
    WHEN NEW.datetime_saida IS NOT NULL 
         AND datetime(NEW.datetime_saida) < datetime(NEW.datetime_entrada)
    BEGIN
      SELECT RAISE(ABORT, 'Data de saída não pode ser anterior à data de entrada');
    END;
  `,

  down: `
    DROP TRIGGER IF EXISTS update_trades_timestamp;
    DROP TRIGGER IF EXISTS validate_tipo_operacao;
    DROP TRIGGER IF EXISTS validate_positive_values;
    DROP TRIGGER IF EXISTS validate_dates;
  `
}
