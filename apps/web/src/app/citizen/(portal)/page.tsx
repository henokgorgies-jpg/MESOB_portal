import { redirect } from 'next/navigation';

/**
 * /citizen — redirect to the dashboard (citizen layout handles
 * auth-gating and will push to /citizen/login if not logged in).
 */
export default function CitizenIndexPage() {
  redirect('/citizen/dashboard');
}
