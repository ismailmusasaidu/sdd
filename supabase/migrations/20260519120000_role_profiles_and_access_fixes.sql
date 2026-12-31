-- Create role profiles when Auth creates a user. This also works when email
-- confirmation is enabled and the browser has no authenticated session yet.
CREATE OR REPLACE FUNCTION public.create_role_profile_for_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  account_type text := NEW.raw_user_meta_data ->> 'account_type';
  profile_data jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  years_experience integer := 0;
BEGIN
  IF account_type = 'customer' THEN
    INSERT INTO public.customer_profiles (id, full_name, email, phone, location)
    VALUES (
      NEW.id,
      COALESCE(profile_data ->> 'full_name', ''),
      COALESCE(NEW.email, ''),
      COALESCE(profile_data ->> 'phone', ''),
      COALESCE(profile_data ->> 'location', '')
    ) ON CONFLICT (id) DO NOTHING;
  ELSIF account_type = 'provider' THEN
    IF COALESCE(profile_data ->> 'experience_years', '') ~ '^[0-9]{1,2}$' THEN
      years_experience := (profile_data ->> 'experience_years')::integer;
    END IF;
    INSERT INTO public.provider_profiles
      (id, full_name, email, phone, service_category, experience_years, location, bio, status)
    VALUES (
      NEW.id,
      COALESCE(profile_data ->> 'full_name', ''),
      COALESCE(NEW.email, ''),
      COALESCE(profile_data ->> 'phone', ''),
      COALESCE(profile_data ->> 'service_category', 'Other'),
      years_experience,
      COALESCE(profile_data ->> 'location', ''),
      COALESCE(profile_data ->> 'bio', ''),
      'pending'
    ) ON CONFLICT (id) DO NOTHING;
  ELSIF account_type = 'business' THEN
    INSERT INTO public.business_profiles
      (id, company_name, contact_name, email, phone, location, industry, company_size, status)
    VALUES (
      NEW.id,
      COALESCE(profile_data ->> 'company_name', ''),
      COALESCE(profile_data ->> 'contact_name', ''),
      COALESCE(NEW.email, ''),
      COALESCE(profile_data ->> 'phone', ''),
      COALESCE(profile_data ->> 'location', ''),
      COALESCE(profile_data ->> 'industry', ''),
      COALESCE(profile_data ->> 'company_size', ''),
      'pending'
    ) ON CONFLICT (id) DO NOTHING;
  ELSIF account_type = 'agent' THEN
    INSERT INTO public.agent_profiles
      (id, full_name, email, phone, location, company_name, status)
    VALUES (
      NEW.id,
      COALESCE(profile_data ->> 'full_name', ''),
      COALESCE(NEW.email, ''),
      COALESCE(profile_data ->> 'phone', ''),
      COALESCE(profile_data ->> 'location', ''),
      COALESCE(profile_data ->> 'company_name', ''),
      'pending'
    ) ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS create_role_profile_after_auth_user_insert ON auth.users;
CREATE TRIGGER create_role_profile_after_auth_user_insert
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_role_profile_for_new_user();

-- Complete the provider document schema. The first provider migration created
-- a legacy document_url/status shape, so IF NOT EXISTS alone did not add the
-- columns consumed by the current provider dashboard.
ALTER TABLE public.provider_documents ADD COLUMN IF NOT EXISTS file_url text;
ALTER TABLE public.provider_documents ADD COLUMN IF NOT EXISTS file_name text;
ALTER TABLE public.provider_documents ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false;
ALTER TABLE public.provider_documents ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE public.provider_documents ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES auth.users(id);
ALTER TABLE public.provider_documents ADD COLUMN IF NOT EXISTS rejection_reason text;
ALTER TABLE public.provider_documents ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'provider_documents' AND column_name = 'document_url'
  ) THEN
    EXECUTE 'UPDATE public.provider_documents SET file_url = COALESCE(file_url, document_url)';
    EXECUTE 'ALTER TABLE public.provider_documents ALTER COLUMN document_url DROP NOT NULL';
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'provider_documents' AND column_name = 'uploaded_at'
  ) THEN
    EXECUTE 'UPDATE public.provider_documents SET created_at = COALESCE(created_at, uploaded_at, now())';
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'provider_documents' AND column_name = 'status'
  ) THEN
    EXECUTE 'UPDATE public.provider_documents SET verified = (status = ''verified'') WHERE status IS NOT NULL';
  END IF;
END;
$$;

-- Customer-owned bookings can only be cancelled while they are still open.
DROP POLICY IF EXISTS "Customers can cancel own bookings" ON public.service_bookings;
CREATE POLICY "Customers can cancel own bookings"
  ON public.service_bookings FOR UPDATE TO authenticated
  USING (customer_id = auth.uid() AND status IN ('new', 'contacted'))
  WITH CHECK (customer_id = auth.uid() AND status = 'cancelled');

-- Admin UI uses the publishable client, so its operations need explicit RLS
-- policies. Keep the role check on trusted app_metadata only.
DROP POLICY IF EXISTS "Admins can view all business profiles" ON public.business_profiles;
CREATE POLICY "Admins can view all business profiles"
  ON public.business_profiles FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can update business profiles" ON public.business_profiles;
CREATE POLICY "Admins can update business profiles"
  ON public.business_profiles FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can view all business bookings" ON public.business_bookings;
CREATE POLICY "Admins can view all business bookings"
  ON public.business_bookings FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can update all business bookings" ON public.business_bookings;
CREATE POLICY "Admins can update all business bookings"
  ON public.business_bookings FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Businesses may edit their contact details but cannot approve themselves or
-- alter admin notes. Providers likewise cannot change their review or metrics.
CREATE OR REPLACE FUNCTION public.protect_role_managed_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF auth.role() <> 'service_role'
     AND (auth.jwt() -> 'app_metadata' ->> 'role') IS DISTINCT FROM 'admin' THEN
    IF TG_TABLE_NAME = 'business_profiles' THEN
      NEW.status := OLD.status;
      NEW.admin_notes := OLD.admin_notes;
    ELSIF TG_TABLE_NAME = 'provider_profiles' THEN
      NEW.status := OLD.status;
      NEW.rating := OLD.rating;
      NEW.total_jobs := OLD.total_jobs;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_business_review_fields ON public.business_profiles;
CREATE TRIGGER protect_business_review_fields
  BEFORE UPDATE ON public.business_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_role_managed_profile_fields();

DROP TRIGGER IF EXISTS protect_provider_review_fields ON public.provider_profiles;
CREATE TRIGGER protect_provider_review_fields
  BEFORE UPDATE ON public.provider_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_role_managed_profile_fields();

-- Remove user_metadata-based admin grants from tables where users can change
-- their own user metadata.
DROP POLICY IF EXISTS "Admin can read all agent profiles" ON public.agent_profiles;
CREATE POLICY "Admin can read all agent profiles"
  ON public.agent_profiles FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admin can update all agent profiles" ON public.agent_profiles;
CREATE POLICY "Admin can update all agent profiles"
  ON public.agent_profiles FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admin can read all agent bookings" ON public.agent_bookings;
CREATE POLICY "Admin can read all agent bookings"
  ON public.agent_bookings FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admin can update all agent bookings" ON public.agent_bookings;
CREATE POLICY "Admin can update all agent bookings"
  ON public.agent_bookings FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can view all documents" ON public.provider_documents;
CREATE POLICY "Admins can view all documents"
  ON public.provider_documents FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can update document verification" ON public.provider_documents;
CREATE POLICY "Admins can update document verification"
  ON public.provider_documents FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Authenticated users can view submissions" ON public.contact_submissions;
CREATE POLICY "Admins can view submissions"
  ON public.contact_submissions FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Provider identity documents are private. Store object paths in file_url and
-- let only the owning provider or a trusted admin read them.
INSERT INTO storage.buckets (id, name, public)
VALUES ('provider-documents', 'provider-documents', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Public can read provider documents" ON storage.objects;
DROP POLICY IF EXISTS "Providers can read own provider documents" ON storage.objects;
CREATE POLICY "Providers and admins can read provider documents"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'provider-documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    )
  );
