'use client';

import { useEffect, useState } from 'react';
import { Toaster } from 'sonner';

/**
 * Renders the Sonner Toaster only after the component has mounted on the
 * client. This prevents React hydration mismatches caused by Sonner's portal
 * and dynamic attributes differing between SSR and the first client render.
 */
export function ClientToaster() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return <Toaster richColors position="top-right" />;
}
