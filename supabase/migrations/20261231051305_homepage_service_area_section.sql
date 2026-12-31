CREATE TABLE IF NOT EXISTS public.homepage_sections (
  section_key text PRIMARY KEY,
  heading text NOT NULL,
  description text NOT NULL DEFAULT '',
  locations text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT homepage_sections_heading_not_blank CHECK (length(btrim(heading)) > 0)
);

ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read homepage sections" ON public.homepage_sections;
CREATE POLICY "Anyone can read homepage sections"
  ON public.homepage_sections FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage homepage sections" ON public.homepage_sections;
CREATE POLICY "Admins can manage homepage sections"
  ON public.homepage_sections FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

GRANT SELECT ON public.homepage_sections TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.homepage_sections TO authenticated;

INSERT INTO public.homepage_sections (section_key, heading, description, locations)
VALUES (
  'service_area',
  'Serving Northern Nigeria',
  'We''re proud to serve communities across Northern Nigeria, connecting local talent with opportunities and providing reliable services to households and businesses.',
  ARRAY['Kano', 'Kaduna', 'Zaria', 'Katsina', 'Sokoto', 'Maiduguri']
)
ON CONFLICT (section_key) DO NOTHING;
