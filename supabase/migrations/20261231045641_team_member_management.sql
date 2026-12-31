CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  position text NOT NULL,
  bio text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  linkedin_url text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT team_members_name_not_blank CHECK (length(btrim(name)) > 0),
  CONSTRAINT team_members_position_not_blank CHECK (length(btrim(position)) > 0)
);

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view active team members" ON public.team_members;
CREATE POLICY "Anyone can view active team members"
  ON public.team_members FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage team members" ON public.team_members;
CREATE POLICY "Admins can manage team members"
  ON public.team_members FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

GRANT SELECT ON public.team_members TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.team_members TO authenticated;

INSERT INTO public.team_members (name, position, bio, image_url, sort_order)
VALUES
  ('Ahmad Hassan', 'Founder & CEO', 'Visionary leader with 15+ years in service industry', 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=400', 1),
  ('Fatima Adeyemi', 'Chief Operations Officer', 'Expert in operational excellence and team management', 'https://images.pexels.com/photos/1181690/pexels-photo-1181690.jpeg?auto=compress&cs=tinysrgb&w=400', 2),
  ('Musa Ibrahim', 'Head of Technology', 'Tech innovator building scalable solutions', 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400', 3),
  ('Zainab Muhammad', 'Head of Quality Assurance', 'Ensuring highest standards in service delivery', 'https://images.pexels.com/photos/1181472/pexels-photo-1181472.jpeg?auto=compress&cs=tinysrgb&w=400', 4),
  ('Ibrahim Yusuf', 'Community Manager', 'Building and nurturing our vibrant community', 'https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=400', 5),
  ('Aisha Kano', 'Marketing Director', 'Connecting us with customers across the region', 'https://images.pexels.com/photos/1381690/pexels-photo-1381690.jpeg?auto=compress&cs=tinysrgb&w=400', 6);
