'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

const RECEPTION_ROLES = [
  'super_admin',
  'mesob_admin',
  'mesob_manager',
  'institution_admin',
  'queue_officer',
  'service_officer',
];

export default function ReceptionLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, isRole } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isDisplayRoute = pathname?.startsWith('/reception/display') ?? false;

  useEffect(() => {
    if (isDisplayRoute || loading) return;
    if (!user) {
      router.replace('/staff/login');
      return;
    }
    if (!isRole(...RECEPTION_ROLES)) {
      router.replace('/citizen/dashboard');
    }
  }, [isDisplayRoute, user, loading, router, isRole]);

  if (isDisplayRoute) {
    return <>{children}</>;
  }

  if (loading || !user || !isRole(...RECEPTION_ROLES)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="w-8 h-8 border-3 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
