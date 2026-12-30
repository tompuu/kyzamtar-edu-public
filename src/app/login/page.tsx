'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { ThemeContainer } from '@/components/brutal/ThemeContainer';
import { BrutalCard } from '@/components/brutal/BrutalCard';
import { BrutalButton } from '@/components/brutal/BrutalButton';

export default function FamilyLoginPage() {
  const router = useRouter();
  const [accessCode, setAccessCode] = useState('');
  const [deviceProfile, setDeviceProfile] = useState<
    'shared' | 'lutfi' | 'farid' | 'satria'
  >('shared');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/family', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode, deviceProfile }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Gagal masuk.');
        return;
      }
      if (deviceProfile === 'lutfi' || deviceProfile === 'farid') {
        router.replace(`/junior/${deviceProfile}`);
      } else if (deviceProfile === 'satria') {
        router.replace('/scholar');
      } else {
        router.replace('/');
      }
      router.refresh();
    } catch {
      setError('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemeContainer theme="scholar-light" className="flex items-center justify-center p-5">
      <main className="w-full max-w-md">
        <BrutalCard className="p-6 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-btn)] border-2 border-[#141413] bg-[var(--accent-secondary)]">
              <Lock className="h-5 w-5 text-[#141413]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold leading-tight">Kyzamtar Edu</h1>
              <p className="text-sm text-[var(--ink-muted)]">
                Akses privat belajar keluarga
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="family-access-code"
                className="mb-1.5 block text-sm font-bold"
              >
                Kode Akses Keluarga
              </label>
              <input
                id="family-access-code"
                type="password"
                required
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                placeholder="Masukkan kode keluarga"
                className="w-full rounded-[var(--radius-btn)] border-2 border-[#141413] bg-[var(--bg-card)] px-3.5 py-3 text-base"
              />
            </div>

            <div>
              <label
                htmlFor="device-owner"
                className="mb-1.5 block text-sm font-bold"
              >
                Perangkat ini dipakai siapa?
              </label>
              <select
                id="device-owner"
                value={deviceProfile}
                onChange={(e) =>
                  setDeviceProfile(
                    e.target.value as 'shared' | 'lutfi' | 'farid' | 'satria'
                  )
                }
                className="w-full rounded-[var(--radius-btn)] border-2 border-[#141413] bg-[var(--bg-card)] px-3.5 py-3 text-sm font-semibold"
              >
                <option value="shared">PC Rumah / HP Orang Tua (Pilih Profil)</option>
                <option value="farid">HP Pribadi Farid (Kelas 3 SD)</option>
                <option value="lutfi">HP Pribadi Lutfi (Kelas 5 SD)</option>
                <option value="satria">HP Pribadi Satria (Kelas 11 SMA IPS)</option>
              </select>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-[var(--radius-btn)] border-2 border-[#141413] bg-[var(--state-retry)] px-3 py-2 text-sm font-bold text-[#141413]"
              >
                {error}
              </p>
            )}

            <BrutalButton
              type="submit"
              variant="primary"
              disabled={loading}
              className="w-full text-base"
            >
              {loading ? 'Memeriksa kode...' : 'Masuk Ruang Belajar'}
            </BrutalButton>
          </form>
        </BrutalCard>
      </main>
    </ThemeContainer>
  );
}
