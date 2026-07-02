/** Preferências padrão da aplicação web (user_preferences no Supabase). */
export const DEFAULT_PREFERENCES = {
  account_capital: 0,
  daily_risk_limit_pct: 0,
  stats_last_reviewed_at: null,
  stats_hidden_cards: [],
  trade_setup_presets: [],
  atlas_setup_vocabulary: [],
  has_gemini_api_key: false,
  /** Prejuízo acumulado anterior ao uso da plataforma (compensação IRPF). */
  fiscal_opening_loss_day_trade: 0,
  fiscal_opening_loss_swing_trade: 0
}
