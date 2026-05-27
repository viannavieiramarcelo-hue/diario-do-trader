-- Fase A — BYOK: chave simétrica em private.atlas_app_config (Supabase hosted não permite ALTER DATABASE SET)

CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO postgres, service_role;

CREATE TABLE IF NOT EXISTS private.atlas_app_config (
  config_key TEXT PRIMARY KEY,
  config_value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

REVOKE ALL ON TABLE private.atlas_app_config FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE private.atlas_app_config TO postgres, service_role;

COMMENT ON TABLE private.atlas_app_config IS
  'Configuração interna BYOK (não exposta via PostgREST). Chave encryption_key: mínimo 32 caracteres.';

CREATE OR REPLACE FUNCTION private.set_atlas_encryption_key(p_key TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = private, public
AS $$
DECLARE
  v_key TEXT;
BEGIN
  v_key := trim(coalesce(p_key, ''));

  IF length(v_key) < 32 THEN
    RAISE EXCEPTION 'Chave inválida (mínimo 32 caracteres).';
  END IF;

  INSERT INTO private.atlas_app_config (config_key, config_value)
  VALUES ('encryption_key', v_key)
  ON CONFLICT (config_key) DO UPDATE
    SET config_value = EXCLUDED.config_value,
        updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION private.set_atlas_encryption_key(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.set_atlas_encryption_key(TEXT) TO postgres, service_role;

COMMENT ON FUNCTION private.set_atlas_encryption_key IS
  'Define a chave simétrica BYOK. Executar uma vez no SQL Editor do Supabase (como postgres).';

CREATE OR REPLACE FUNCTION public._atlas_encryption_key()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = private, public
AS $$
DECLARE
  v_key text;
BEGIN
  SELECT trim(config_value)
  INTO v_key
  FROM private.atlas_app_config
  WHERE config_key = 'encryption_key';

  -- Fallback opcional para supabase start local (superuser pode usar ALTER DATABASE)
  IF v_key IS NULL OR v_key = '' THEN
    v_key := nullif(trim(current_setting('app.settings.atlas_encryption_key', true)), '');
  END IF;

  IF v_key IS NULL OR length(v_key) < 32 THEN
    RAISE EXCEPTION
      'Chave de criptografia BYOK não configurada. Execute no SQL Editor: '
      'SELECT private.set_atlas_encryption_key(''SUA-CHAVE-ALEATORIA-32-CHARS'');';
  END IF;

  RETURN v_key;
END;
$$;

COMMENT ON FUNCTION public._atlas_encryption_key IS
  'Chave simétrica BYOK Gemini (private.atlas_app_config). Obrigatória em dev e prod.';
