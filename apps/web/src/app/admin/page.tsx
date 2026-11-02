import { redirect } from 'next/navigation';

/**
 * /admin — redirect to the main dashboard.
 * The admin layout handles role-based auth-gating.
 */
export default function AdminIndexPage() {
  redirect('/admin/dashboard');
}
