'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

const ADMIN_ROLES = ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor'];
const RECEPTION_ROLES = ['queue_officer', 'service_officer'];

/**
 * Auth layout for public citizen authentication routes (/citizen/login, /citizen/register).
 * Redirects already-authenticated users away from auth pages to their role-appropriate portal.
 */
export default function CitizenAuthLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, isRole } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user) {
      return;
    }
    if (isRole('citizen')) {
      router.replace('/citizen/dashboard');
    } else if (isRole(...ADMIN_ROLES)) {
      router.replace('/admin/dashboard');
    } else if (isRole(...RECEPTION_ROLES)) {
      router.replace('/reception');
    } else {
      router.replace('/');
    }
  }, [user, loading, router, isRole]);

  if (!loading && user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-900 via-primary-800 to-primary-950">
        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
