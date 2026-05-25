-- Fase 2.3 — Supabase Storage para imagens de trades (sem vídeo)
-- Path no bucket: {user_id}/{trade_id}/{filename}
-- Coluna trades.path_imagem armazena esse path relativo

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'trade-media',
  'trade-media',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Políticas storage.objects — tenant = primeira pasta do path (= auth.uid())
-- ---------------------------------------------------------------------------

CREATE POLICY trade_media_select_own
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  );

CREATE POLICY trade_media_insert_own
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  );

CREATE POLICY trade_media_update_own
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  )
  WITH CHECK (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  );

CREATE POLICY trade_media_delete_own
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'trade-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  );

COMMENT ON COLUMN public.trades.path_imagem IS 'Path relativo no bucket trade-media: {user_id}/{trade_id}/{arquivo}';
