'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { BrutalButton } from '@/components/brutal/BrutalButton';

export function LogoutButton({
  endpoint = '/api/auth/family',
  redirectTo = '/login',
  label = 'Keluar',
  className = '',
  iconOnlyMobile = false,
}: {
  endpoint?: '/api/auth/family' | '/api/auth/parent-pin';
  redirectTo?: string;
  label?: string;
  className?: string;
  iconOnlyMobile?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleLogout = async () => {
    setBusy(true);
    try {
      await fetch(endpoint, { method: 'DELETE' });
      router.replace(redirectTo);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <BrutalButton
      variant="surface"
      size={iconOnlyMobile ? 'sm' : 'default'}
      onClick={handleLogout}
      disabled={busy}
      className={
        iconOnlyMobile
          ? `min-w-[44px] px-2.5 text-xs sm:px-3.5 sm:text-sm ${className}`
          : `text-xs sm:text-sm ${className}`
      }
      aria-label={label}
      title={label}
    >
      <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className={iconOnlyMobile ? 'hidden sm:inline' : ''}>
        {busy ? 'Keluar...' : label}
      </span>
    </BrutalButton>
  );
}
