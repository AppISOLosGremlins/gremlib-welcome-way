-- Two real editions for the camera demo. Prices/stock belong to the prototype.
-- Idempotent: do not duplicate an existing ISBN or reset its stock on reapplication.
INSERT INTO public.books (id, title, author, isbn, genre, price, format, stock, description)
SELECT 'e7ba6a71-2e60-4a81-9241-840826813000'::uuid,
  'La psicología del dinero. Cómo piensan los ricos', 'Morgan Housel',
  '9788408268130', 'Economía y empresa', 10.95, 'Tapa blanda', 100,
  'Morgan Housel explora cómo nuestras emociones, experiencias y hábitos influyen en las decisiones económicas. A través de dieciocho lecciones, invita a reflexionar sobre el ahorro, el riesgo y la relación entre dinero y bienestar.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE regexp_replace(isbn, '[^0-9Xx]', '', 'g') = '9788408268130')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.books (id, title, author, isbn, genre, price, format, stock, description)
SELECT 'e7ba6a71-2e60-4a81-9241-846637300500'::uuid,
  'Padre rico, padre pobre', 'Robert T. Kiyosaki',
  '9788466373005', 'Economía y empresa', 11.95, 'Tapa blanda', 90,
  'Robert T. Kiyosaki contrapone dos maneras de entender el trabajo y el dinero para introducir conceptos de educación financiera. El libro reflexiona sobre activos, obligaciones y hábitos, y sobre la importancia de aprender a gestionar los recursos personales.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE regexp_replace(isbn, '[^0-9Xx]', '', 'g') = '9788466373005')
ON CONFLICT (id) DO NOTHING;
