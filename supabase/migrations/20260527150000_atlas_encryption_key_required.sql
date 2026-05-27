-- Fase A — BYOK: exige app.settings.atlas_encryption_key (remove fallback dev hardcoded)

CREATE OR REPLACE FUNCTION public._atlas_encryption_key()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key text;
BEGIN
  v_key := nullif(trim(current_setting('app.settings.atlas_encryption_key', true)), '');

  IF v_key IS NULL OR length(v_key) < 32 THEN
    RAISE EXCEPTION
      'app.settings.atlas_encryption_key não configurada ou inválida (mínimo 32 caracteres). '
      'Defina no SQL Editor: ALTER DATABASE postgres SET app.settings.atlas_encryption_key = ''SUA-CHAVE-ALEATORIA-32-CHARS'';';
  END IF;

  RETURN v_key;
END;
$$;

COMMENT ON FUNCTION public._atlas_encryption_key IS
  'Chave simétrica BYOK Gemini. Obrigatória em todos os ambientes (dev e prod).';
