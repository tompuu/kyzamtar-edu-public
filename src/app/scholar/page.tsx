import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  DEVICE_PROFILE_COOKIE_NAME,
  PARENT_COOKIE_NAME,
  hasValidFamilyAccess,
  verifyParentSessionToken,
} from '@/lib/auth/session';
import { ScholarWorkspace } from '@/components/workspace/ScholarWorkspace';

export const dynamic = 'force-dynamic';

export default async function ScholarPage() {
  if (!(await hasValidFamilyAccess())) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const deviceOwner = cookieStore.get(DEVICE_PROFILE_COOKIE_NAME)?.value;
  const parentUnlocked = verifyParentSessionToken(
    cookieStore.get(PARENT_COOKIE_NAME)?.value
  );
  if (deviceOwner && deviceOwner !== 'satria' && !parentUnlocked) {
    if (deviceOwner === 'lutfi' || deviceOwner === 'farid') {
      redirect(`/junior/${deviceOwner}`);
    }
  }

  const isPersonalDevice = deviceOwner === 'satria' && !parentUnlocked;
  return <ScholarWorkspace isPersonalDevice={isPersonalDevice} />;
}
