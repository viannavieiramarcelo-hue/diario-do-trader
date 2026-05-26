-- Fase 3 — BYOK Gemini: credenciais criptografadas, sem leitura direta pelo client

CREATE TABLE public.user_atlas_credentials (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  gemini_api_key_enc BYTEA NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER user_atlas_credentials_set_updated_at
  BEFORE UPDATE ON public.user_atlas_credentials
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

COMMENT ON TABLE public.user_atlas_credentials IS
  'Chave Gemini BYOK criptografada (pgcrypto). Leitura apenas via service_role / Edge Functions.';

ALTER TABLE public.user_atlas_credentials ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_atlas_credentials FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_atlas_credentials TO service_role;

-- Chave simétrica: defina app.settings.atlas_encryption_key no SQL Editor (32+ chars).
-- Fallback dev-only abaixo — rotacionar antes do go-live prod.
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
  IF v_key IS NOT NULL AND length(v_key) >= 16 THEN
    RETURN v_key;
  END IF;

  RETURN 'dtt-dev-atlas-enc-key-change-before-prod';
END;
$$;

REVOKE ALL ON FUNCTION public._atlas_encryption_key() FROM PUBLIC;

CREATE OR REPLACE FUNCTION public._normalize_gemini_api_key(p_key text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_key text;
BEGIN
  v_key := trim(coalesce(p_key, ''));
  IF v_key = '' THEN
    RAISE EXCEPTION 'Informe a API Key do Gemini.';
  END IF;
  IF length(v_key) < 20 OR length(v_key) > 120 THEN
    RAISE EXCEPTION 'Chave Gemini inválida.';
  END IF;
  IF v_key !~ '^AIza[0-9A-Za-z_-]+$' THEN
    RAISE EXCEPTION 'Chave Gemini inválida.';
  END IF;
  RETURN v_key;
END;
$$;

REVOKE ALL ON FUNCTION public._normalize_gemini_api_key(text) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public._atlas_encrypt_gemini_key(p_plain text)
RETURNS bytea
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN pgp_sym_encrypt(
    public._normalize_gemini_api_key(p_plain),
    public._atlas_encryption_key()
  );
END;
$$;

REVOKE ALL ON FUNCTION public._atlas_encrypt_gemini_key(text) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public._atlas_decrypt_gemini_key(p_cipher bytea)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN pgp_sym_decrypt(p_cipher, public._atlas_encryption_key());
END;
$$;

REVOKE ALL ON FUNCTION public._atlas_decrypt_gemini_key(bytea) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public._atlas_decrypt_gemini_key(bytea) TO service_role;

CREATE OR REPLACE FUNCTION public.set_my_gemini_api_key(p_api_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_cipher BYTEA;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  v_cipher := public._atlas_encrypt_gemini_key(p_api_key);

  INSERT INTO public.user_atlas_credentials (user_id, gemini_api_key_enc)
  VALUES (v_user_id, v_cipher)
  ON CONFLICT (user_id) DO UPDATE
    SET gemini_api_key_enc = EXCLUDED.gemini_api_key_enc,
        updated_at = now();

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.set_my_gemini_api_key(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_my_gemini_api_key(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.clear_my_gemini_api_key()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM public.user_atlas_credentials
  WHERE user_id = v_user_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.clear_my_gemini_api_key() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.clear_my_gemini_api_key() TO authenticated;

CREATE OR REPLACE FUNCTION public.has_my_gemini_api_key()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_atlas_credentials
    WHERE user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.has_my_gemini_api_key() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_my_gemini_api_key() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_user_gemini_api_key_for_service(p_user_id UUID)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cipher BYTEA;
  v_plain text;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT gemini_api_key_enc
  INTO v_cipher
  FROM public.user_atlas_credentials
  WHERE user_id = p_user_id;

  IF v_cipher IS NULL THEN
    RETURN NULL;
  END IF;

  v_plain := public._atlas_decrypt_gemini_key(v_cipher);
  RETURN nullif(trim(v_plain), '');
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Falha ao descriptografar chave Gemini do usuário.';
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_gemini_api_key_for_service(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_gemini_api_key_for_service(uuid) TO service_role;

-- Impede gravar gemini_api_key no KV legado (user_preferences)
CREATE OR REPLACE FUNCTION public.user_preferences_block_secret_keys()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.key = 'gemini_api_key' THEN
    RAISE EXCEPTION
      'Chave Gemini deve ser salva via set_my_gemini_api_key(). Não use user_preferences.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_preferences_block_secret_keys ON public.user_preferences;
CREATE TRIGGER user_preferences_block_secret_keys
  BEFORE INSERT OR UPDATE ON public.user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.user_preferences_block_secret_keys();

-- Migra chaves legadas (plaintext JSONB) para o vault criptografado
INSERT INTO public.user_atlas_credentials (user_id, gemini_api_key_enc)
SELECT
  up.user_id,
  public._atlas_encrypt_gemini_key(trim(both '"' from up.value::text))
FROM public.user_preferences up
WHERE up.key = 'gemini_api_key'
  AND up.value IS NOT NULL
  AND up.value::text NOT IN ('null', '""')
  AND length(trim(both '"' from up.value::text)) >= 20
ON CONFLICT (user_id) DO UPDATE
  SET gemini_api_key_enc = EXCLUDED.gemini_api_key_enc,
      updated_at = now();

DELETE FROM public.user_preferences
WHERE key = 'gemini_api_key';

COMMENT ON FUNCTION public.set_my_gemini_api_key IS
  'Persiste chave Gemini BYOK criptografada (write-only pelo client autenticado).';

COMMENT ON FUNCTION public.has_my_gemini_api_key IS
  'Indica se o usuário configurou chave Gemini própria (sem expor o valor).';

COMMENT ON FUNCTION public.get_user_gemini_api_key_for_service IS
  'Descriptografa chave BYOK — apenas service_role (Edge Functions ATLAS).';
