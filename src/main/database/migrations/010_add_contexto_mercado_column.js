export default {
  version: 10,
  name: 'add_contexto_mercado_column',

  up: `
    ALTER TABLE trades ADD COLUMN contexto_mercado TEXT;
  `,

  down: `
    -- SQLite não suporta DROP COLUMN diretamente de forma simples,
    -- mas em versões recentes suporta. Para compatibilidade,
    -- em caso de rollback, ignoraremos ou faríamos recriação da tabela.
    ALTER TABLE trades DROP COLUMN contexto_mercado;
  `
}
