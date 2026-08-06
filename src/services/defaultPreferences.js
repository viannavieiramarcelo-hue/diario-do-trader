/** Preferências padrão da aplicação web (user_preferences no Supabase). */
export const DEFAULT_PREFERENCES = {
  account_capital: 0,
  daily_risk_limit_pct: 0,
  stats_hidden_cards: [],
  atlas_setup_vocabulary: [],

  has_gemini_api_key: false,
  /** Soft mode: reduz pedido de diário rico durante drawdown prolongado. */
  drawdown_mode: false,
  /** Prejuízo acumulado anterior ao uso da plataforma (compensação IRPF). */
  fiscal_opening_loss_day_trade: 0,
  fiscal_opening_loss_swing_trade: 0
}
