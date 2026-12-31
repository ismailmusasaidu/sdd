CREATE TABLE IF NOT EXISTS public.service_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL DEFAULT 'Other',
  description text NOT NULL DEFAULT '',
  features text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT service_catalog_name_not_blank CHECK (length(btrim(name)) > 0),
  CONSTRAINT service_catalog_category_not_blank CHECK (length(btrim(category)) > 0)
);

ALTER TABLE public.service_catalog ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view active services" ON public.service_catalog;
CREATE POLICY "Anyone can view active services"
  ON public.service_catalog FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage services" ON public.service_catalog;
CREATE POLICY "Admins can manage services"
  ON public.service_catalog FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

GRANT SELECT ON public.service_catalog TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.service_catalog TO authenticated;

INSERT INTO public.service_catalog (name, category, description, features, sort_order)
VALUES
  ('Professional Cleaner', 'Home care', 'A calmer, fresher home with reliable help for everyday and deep cleaning.', ARRAY['Home and office cleaning', 'Deep and move-in cleans', 'Regular scheduled visits'], 1),
  ('Professional Driver', 'Transport', 'Dependable drivers for daily travel, business trips, and airport runs.', ARRAY['Personal and business trips', 'Airport transfers', 'Long-distance journeys'], 2),
  ('Licensed Electrician', 'Skilled trades', 'Careful electrical installation, troubleshooting, and repair for your space.', ARRAY['Wiring and installations', 'Fault finding and repair', 'Generator and solar setup'], 3),
  ('Expert Plumber', 'Skilled trades', 'Get leaks, drainage, and water systems sorted by an experienced plumber.', ARRAY['Pipe repair and installation', 'Leak and drainage fixes', 'Kitchen and bathroom plumbing'], 4),
  ('Carpenter & Woodwork', 'Skilled trades', 'Made-to-fit furniture and reliable woodwork for homes and businesses.', ARRAY['Custom furniture', 'Cabinet and door fitting', 'Furniture and wood repairs'], 5),
  ('Repair Technician', 'Skilled trades', 'Practical support for appliances, electronics, AC, and everyday repairs.', ARRAY['Appliance servicing', 'AC and electronics repair', 'General maintenance'], 6),
  ('Cook & Personal Chef', 'Home care', 'Good food for everyday routines, special occasions, and busy teams.', ARRAY['Daily meal preparation', 'Event and office catering', 'Meal planning and dietary needs'], 7),
  ('Tutor & Instructor', 'Learning', 'Patient, qualified tutors for school subjects, exam prep, and new skills.', ARRAY['Primary and secondary subjects', 'Exam preparation', 'Languages and professional skills'], 8)
ON CONFLICT (name) DO NOTHING;
