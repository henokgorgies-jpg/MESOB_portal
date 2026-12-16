-- ============================================================================
-- Migration: Add public contact_inquiries table with Fail-Closed RLS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public."contact_inquiries" (
  "id" TEXT NOT NULL,
  "referenceNumber" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "contact" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'NEW',
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "contact_inquiries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "contact_inquiries_referenceNumber_key"
  ON public."contact_inquiries"("referenceNumber");

ALTER TABLE public."contact_inquiries" ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON TABLE public."contact_inquiries" FROM anon';
    EXECUTE 'DROP POLICY IF EXISTS "deny_anon_all" ON public."contact_inquiries"';
    EXECUTE 'CREATE POLICY "deny_anon_all" ON public."contact_inquiries" AS RESTRICTIVE FOR ALL TO anon USING (false) WITH CHECK (false)';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON TABLE public."contact_inquiries" FROM authenticated';
    EXECUTE 'DROP POLICY IF EXISTS "deny_authenticated_all" ON public."contact_inquiries"';
    EXECUTE 'CREATE POLICY "deny_authenticated_all" ON public."contact_inquiries" AS RESTRICTIVE FOR ALL TO authenticated USING (false) WITH CHECK (false)';
  END IF;
END $$;
