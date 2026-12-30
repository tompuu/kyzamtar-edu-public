import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import {
  DEVICE_PROFILE_COOKIE_NAME,
  PARENT_COOKIE_NAME,
  hasValidFamilyAccess,
  verifyParentSessionToken,
} from '@/lib/auth/session';
import { JuniorWorkspace } from '@/components/workspace/JuniorWorkspace';

export const dynamic = 'force-dynamic';

export default async function JuniorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!(await hasValidFamilyAccess())) {
    redirect('/login');
  }
  const { slug } = await params;
  if (slug !== 'lutfi' && slug !== 'farid') {
    notFound();
  }

  const cookieStore = await cookies();
  const deviceOwner = cookieStore.get(DEVICE_PROFILE_COOKIE_NAME)?.value;
  const parentUnlocked = verifyParentSessionToken(
    cookieStore.get(PARENT_COOKIE_NAME)?.value
  );
  if (deviceOwner && deviceOwner !== slug && !parentUnlocked) {
    if (deviceOwner === 'lutfi' || deviceOwner === 'farid') {
      redirect(`/junior/${deviceOwner}`);
    }
    if (deviceOwner === 'satria') {
      redirect('/scholar');
    }
  }

  const isPersonalDevice = deviceOwner === slug && !parentUnlocked;
  return <JuniorWorkspace slug={slug} isPersonalDevice={isPersonalDevice} />;
}
