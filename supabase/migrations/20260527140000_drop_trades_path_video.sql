-- Fase 11 — mídia somente imagem (Storage trade-media não aceita vídeo)

ALTER TABLE public.trades
  DROP COLUMN IF EXISTS path_video;
