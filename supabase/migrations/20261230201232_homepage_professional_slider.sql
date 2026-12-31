CREATE TABLE IF NOT EXISTS public.homepage_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text NOT NULL,
  service_category text NOT NULL,
  image_url text NOT NULL,
  cta_label text NOT NULL DEFAULT 'Book this service',
  cta_service text NOT NULL DEFAULT 'Cleaner',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.homepage_slides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view active homepage slides" ON public.homepage_slides;
CREATE POLICY "Anyone can view active homepage slides"
  ON public.homepage_slides FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage homepage slides" ON public.homepage_slides;
CREATE POLICY "Admins can manage homepage slides"
  ON public.homepage_slides FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'homepage-slides',
  'homepage-slides',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view homepage slide images" ON storage.objects;
CREATE POLICY "Public can view homepage slide images"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'homepage-slides');

DROP POLICY IF EXISTS "Admins can upload homepage slide images" ON storage.objects;
CREATE POLICY "Admins can upload homepage slide images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'homepage-slides'
    AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

DROP POLICY IF EXISTS "Admins can update homepage slide images" ON storage.objects;
CREATE POLICY "Admins can update homepage slide images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'homepage-slides' AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (bucket_id = 'homepage-slides' AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can delete homepage slide images" ON storage.objects;
CREATE POLICY "Admins can delete homepage slide images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'homepage-slides' AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
