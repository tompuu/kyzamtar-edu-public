import { redirect } from 'next/navigation';
import { hasValidFamilyAccess } from '@/lib/auth/session';
import { ParentDashboardClient } from '@/components/workspace/ParentDashboardClient';

export const dynamic = 'force-dynamic';

export default async function ParentPage() {
  if (!(await hasValidFamilyAccess())) {
    redirect('/login');
  }
  return <ParentDashboardClient />;
}
