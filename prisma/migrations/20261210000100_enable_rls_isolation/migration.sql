-- ============================================================================
-- Migration: Enable Row-Level Security (RLS) & PostgREST Isolation
-- Finding: DB_RLS_MIGRATIONS (TC-INF-04)
-- Scope: All 46 tables in public schema
-- Compatibility: Runs cleanly on both vanilla PostgreSQL (postgres:16-alpine)
--   and Supabase PostgreSQL by guarding Supabase-specific roles (anon,
--   authenticated) and auth.uid() checks inside DO blocks with EXECUTE.
-- Note: Prisma ORM connects as the database/table owner (non-FORCE RLS), so
--   backend NestJS/Prisma operations continue unaffected while PostgREST
--   Data API roles are locked down fail-closed.
-- ============================================================================

-- 1. Enable RLS on all 46 public schema tables
ALTER TABLE public."roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."permissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."role_permissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."user_roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."refresh_tokens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."otp_codes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."institutions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."institution_users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."service_counters" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."citizen_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."citizen_documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."citizen_visits" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."service_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."services" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."service_requirements" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."service_form_defs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."applications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."application_field_values" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."application_documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."application_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."application_status_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."appointment_slots" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."appointments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."queue_tickets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."queue_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."counter_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."complaints" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."complaint_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."complaint_status_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."feedback" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."satisfaction_surveys" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."survey_responses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."payment_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."payment_transactions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."pages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."news" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."news_comments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."announcements" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."banners" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."media_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."faqs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."translations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."notifications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."system_settings" ENABLE ROW LEVEL SECURITY;

-- 2. Revoke default PostgREST privileges and enforce deny-all for `anon`
DO $$
DECLARE
  tbl TEXT;
  all_tables TEXT[] := ARRAY[
    'roles', 'permissions', 'role_permissions', 'users', 'user_roles',
    'refresh_tokens', 'otp_codes', 'institutions', 'institution_users',
    'service_counters', 'citizen_profiles', 'citizen_documents', 'citizen_visits',
    'service_categories', 'services', 'service_requirements', 'service_form_defs',
    'applications', 'application_field_values', 'application_documents',
    'application_assignments', 'application_status_history', 'appointment_slots',
    'appointments', 'queue_tickets', 'queue_events', 'counter_sessions',
    'complaints', 'complaint_assignments', 'complaint_status_history',
    'feedback', 'satisfaction_surveys', 'survey_responses', 'payment_requests',
    'payment_transactions', 'pages', 'news', 'news_comments', 'announcements',
    'banners', 'media_items', 'faqs', 'translations', 'notifications',
    'audit_logs', 'system_settings'
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    FOREACH tbl IN ARRAY all_tables LOOP
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "deny_anon_all" ON public.%I', tbl);
      EXECUTE format(
        'CREATE POLICY "deny_anon_all" ON public.%I AS RESTRICTIVE FOR ALL TO anon USING (false) WITH CHECK (false)',
        tbl
      );
    END LOOP;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    FOREACH tbl IN ARRAY all_tables LOOP
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM authenticated', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "deny_authenticated_all" ON public.%I', tbl);
    END LOOP;

    -- Default deny-all for internal, credential, audit, and system tables
    FOREACH tbl IN ARRAY ARRAY[
      'roles', 'permissions', 'role_permissions', 'user_roles',
      'refresh_tokens', 'otp_codes', 'institution_users',
      'application_assignments', 'complaint_assignments', 'counter_sessions',
      'queue_events', 'payment_requests', 'payment_transactions',
      'audit_logs', 'system_settings', 'citizen_visits', 'media_items'
    ] LOOP
      EXECUTE format(
        'CREATE POLICY "deny_authenticated_all" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (false) WITH CHECK (false)',
        tbl
      );
    END LOOP;

    -- Guarded ownership & institution-scoped policies when Supabase auth.uid() exists
    IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth')
       AND EXISTS (
         SELECT 1
         FROM pg_proc p
         JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname = 'auth' AND p.proname = 'uid'
       ) THEN

      -- User-owned records
      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_user_select" ON public."users"';
      EXECUTE 'CREATE POLICY "authenticated_own_user_select" ON public."users" FOR SELECT TO authenticated USING ("id" = auth.uid()::text AND "deletedAt" IS NULL)';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_notifications" ON public."notifications"';
      EXECUTE 'CREATE POLICY "authenticated_own_notifications" ON public."notifications" FOR SELECT TO authenticated USING ("userId" = auth.uid()::text)';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_news_comments" ON public."news_comments"';
      EXECUTE 'CREATE POLICY "authenticated_own_news_comments" ON public."news_comments" FOR ALL TO authenticated USING ("userId" = auth.uid()::text) WITH CHECK ("userId" = auth.uid()::text)';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_citizen_profile" ON public."citizen_profiles"';
      EXECUTE 'CREATE POLICY "authenticated_own_citizen_profile" ON public."citizen_profiles" FOR SELECT TO authenticated USING ("userId" = auth.uid()::text)';

      -- Citizen-profile-owned records
      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_citizen_documents" ON public."citizen_documents"';
      EXECUTE 'CREATE POLICY "authenticated_own_citizen_documents" ON public."citizen_documents" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."citizen_profiles" cp WHERE cp."id" = "citizenProfileId" AND cp."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_applications" ON public."applications"';
      EXECUTE 'CREATE POLICY "authenticated_own_applications" ON public."applications" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."citizen_profiles" cp WHERE cp."id" = "citizenProfileId" AND cp."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_app_fields" ON public."application_field_values"';
      EXECUTE 'CREATE POLICY "authenticated_own_app_fields" ON public."application_field_values" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."applications" a JOIN public."citizen_profiles" cp ON cp."id" = a."citizenProfileId" WHERE a."id" = "applicationId" AND cp."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_app_docs" ON public."application_documents"';
      EXECUTE 'CREATE POLICY "authenticated_own_app_docs" ON public."application_documents" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."applications" a JOIN public."citizen_profiles" cp ON cp."id" = a."citizenProfileId" WHERE a."id" = "applicationId" AND cp."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_app_history" ON public."application_status_history"';
      EXECUTE 'CREATE POLICY "authenticated_own_app_history" ON public."application_status_history" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."applications" a JOIN public."citizen_profiles" cp ON cp."id" = a."citizenProfileId" WHERE a."id" = "applicationId" AND cp."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_appointments" ON public."appointments"';
      EXECUTE 'CREATE POLICY "authenticated_own_appointments" ON public."appointments" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."citizen_profiles" cp WHERE cp."id" = "citizenProfileId" AND cp."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_complaints" ON public."complaints"';
      EXECUTE 'CREATE POLICY "authenticated_own_complaints" ON public."complaints" FOR SELECT TO authenticated USING ("citizenProfileId" IS NOT NULL AND EXISTS (SELECT 1 FROM public."citizen_profiles" cp WHERE cp."id" = "citizenProfileId" AND cp."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_complaint_history" ON public."complaint_status_history"';
      EXECUTE 'CREATE POLICY "authenticated_own_complaint_history" ON public."complaint_status_history" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."complaints" c JOIN public."citizen_profiles" cp ON cp."id" = c."citizenProfileId" WHERE c."id" = "complaintId" AND cp."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_feedback" ON public."feedback"';
      EXECUTE 'CREATE POLICY "authenticated_own_feedback" ON public."feedback" FOR SELECT TO authenticated USING ("citizenProfileId" IS NOT NULL AND EXISTS (SELECT 1 FROM public."citizen_profiles" cp WHERE cp."id" = "citizenProfileId" AND cp."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_own_survey_responses" ON public."survey_responses"';
      EXECUTE 'CREATE POLICY "authenticated_own_survey_responses" ON public."survey_responses" FOR SELECT TO authenticated USING ("citizenProfileId" IS NOT NULL AND EXISTS (SELECT 1 FROM public."citizen_profiles" cp WHERE cp."id" = "citizenProfileId" AND cp."userId" = auth.uid()::text))';

      -- Institution-scoped staff records
      EXECUTE 'DROP POLICY IF EXISTS "authenticated_institution_counters" ON public."service_counters"';
      EXECUTE 'CREATE POLICY "authenticated_institution_counters" ON public."service_counters" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."institution_users" iu WHERE iu."institutionId" = "institutionId" AND iu."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_institution_slots" ON public."appointment_slots"';
      EXECUTE 'CREATE POLICY "authenticated_institution_slots" ON public."appointment_slots" FOR SELECT TO authenticated USING ("institutionId" IS NOT NULL AND EXISTS (SELECT 1 FROM public."institution_users" iu WHERE iu."institutionId" = "institutionId" AND iu."userId" = auth.uid()::text))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_institution_queue_tickets" ON public."queue_tickets"';
      EXECUTE 'CREATE POLICY "authenticated_institution_queue_tickets" ON public."queue_tickets" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."services" s JOIN public."institution_users" iu ON iu."institutionId" = s."institutionId" WHERE s."id" = "serviceId" AND iu."userId" = auth.uid()::text))';

      -- Public/active catalog & published CMS read policies for authenticated role
      EXECUTE 'DROP POLICY IF EXISTS "authenticated_active_institutions" ON public."institutions"';
      EXECUTE 'CREATE POLICY "authenticated_active_institutions" ON public."institutions" FOR SELECT TO authenticated USING ("status" = ''ACTIVE'' AND "deletedAt" IS NULL)';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_active_categories" ON public."service_categories"';
      EXECUTE 'CREATE POLICY "authenticated_active_categories" ON public."service_categories" FOR SELECT TO authenticated USING ("isActive" = true)';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_active_services" ON public."services"';
      EXECUTE 'CREATE POLICY "authenticated_active_services" ON public."services" FOR SELECT TO authenticated USING ("status" = ''ACTIVE'' AND "deletedAt" IS NULL)';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_active_service_reqs" ON public."service_requirements"';
      EXECUTE 'CREATE POLICY "authenticated_active_service_reqs" ON public."service_requirements" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."services" s WHERE s."id" = "serviceId" AND s."status" = ''ACTIVE'' AND s."deletedAt" IS NULL))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_active_service_forms" ON public."service_form_defs"';
      EXECUTE 'CREATE POLICY "authenticated_active_service_forms" ON public."service_form_defs" FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public."services" s WHERE s."id" = "serviceId" AND s."status" = ''ACTIVE'' AND s."deletedAt" IS NULL))';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_published_pages" ON public."pages"';
      EXECUTE 'CREATE POLICY "authenticated_published_pages" ON public."pages" FOR SELECT TO authenticated USING ("status" = ''PUBLISHED'')';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_published_news" ON public."news"';
      EXECUTE 'CREATE POLICY "authenticated_published_news" ON public."news" FOR SELECT TO authenticated USING ("status" = ''PUBLISHED'')';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_published_announcements" ON public."announcements"';
      EXECUTE 'CREATE POLICY "authenticated_published_announcements" ON public."announcements" FOR SELECT TO authenticated USING ("status" = ''PUBLISHED'')';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_active_banners" ON public."banners"';
      EXECUTE 'CREATE POLICY "authenticated_active_banners" ON public."banners" FOR SELECT TO authenticated USING ("isActive" = true)';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_active_faqs" ON public."faqs"';
      EXECUTE 'CREATE POLICY "authenticated_active_faqs" ON public."faqs" FOR SELECT TO authenticated USING ("isActive" = true)';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_active_surveys" ON public."satisfaction_surveys"';
      EXECUTE 'CREATE POLICY "authenticated_active_surveys" ON public."satisfaction_surveys" FOR SELECT TO authenticated USING ("isActive" = true)';

      EXECUTE 'DROP POLICY IF EXISTS "authenticated_translations_read" ON public."translations"';
      EXECUTE 'CREATE POLICY "authenticated_translations_read" ON public."translations" FOR SELECT TO authenticated USING (true)';
    END IF;
  END IF;
END $$;
