-- Índices alinhados ao SQLite (migrations 002, 004, 006) + multi-tenant

-- trades
CREATE INDEX idx_trades_user_datetime_entrada
  ON public.trades (user_id, datetime_entrada DESC);

CREATE INDEX idx_trades_user_ativo
  ON public.trades (user_id, ativo);

CREATE INDEX idx_trades_user_tipo_operacao
  ON public.trades (user_id, tipo_operacao);

CREATE INDEX idx_trades_user_categoria
  ON public.trades (user_id, categoria);

CREATE INDEX idx_trades_user_list
  ON public.trades (user_id, datetime_entrada DESC, ativo, tipo_operacao);

CREATE INDEX idx_trades_user_favorite
  ON public.trades (user_id, is_favorite, datetime_entrada DESC);

-- darf_payments
CREATE INDEX idx_darf_payments_user_status
  ON public.darf_payments (user_id, status);

CREATE INDEX idx_darf_payments_user_month
  ON public.darf_payments (user_id, month_key);

-- pregao_fiscal
CREATE INDEX idx_pregao_fiscal_user_date
  ON public.pregao_fiscal (user_id, date_key DESC);

-- user_preferences
CREATE INDEX idx_user_preferences_user_id
  ON public.user_preferences (user_id);
