import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { BookOpen, ShieldCheck, GraduationCap } from 'lucide-react';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  DEVICE_PROFILE_COOKIE_NAME,
  FAMILY_COOKIE_NAME,
  PARENT_COOKIE_NAME,
  verifyFamilySessionToken,
  verifyParentSessionToken,
} from '@/lib/auth/session';
import { getStudyTargetDayParts } from '@/lib/curriculum/seed-data';
import { ThemeContainer } from '@/components/brutal/ThemeContainer';
import { BrutalCard } from '@/components/brutal/BrutalCard';
import { LogoutButton } from '@/components/auth/LogoutButton';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ switch?: string }>;
}) {
  const cookieStore = await cookies();
  const familyToken = cookieStore.get(FAMILY_COOKIE_NAME)?.value;
  const requireGate = Boolean(process.env.FAMILY_ACCESS_CODE);

  if (requireGate && !verifyFamilySessionToken(familyToken)) {
    redirect('/login');
  }

  const sp = await searchParams;
  const forceSwitch = sp.switch === '1';
  const deviceOwner = cookieStore.get(DEVICE_PROFILE_COOKIE_NAME)?.value;
  const parentUnlocked = verifyParentSessionToken(
    cookieStore.get(PARENT_COOKIE_NAME)?.value
  );
  if (!forceSwitch || (deviceOwner && !parentUnlocked)) {
    if (deviceOwner === 'lutfi' || deviceOwner === 'farid') {
      redirect(`/junior/${deviceOwner}`);
    }
    if (deviceOwner === 'satria') {
      redirect('/scholar');
    }
  }

  await ensureSqliteWal();
  const studyTarget = getStudyTargetDayParts();
  const { dayOfWeek } = studyTarget;
  const profiles = await prisma.childProfile.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      schedules: {
        where: { dayOfWeek },
        include: { subject: true },
      },
    },
  });

  return (
    <ThemeContainer theme="scholar-light" className="p-5 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#141413] pb-5">
          <div>
            <p className="mb-1 text-xs font-bold tracking-wide text-[var(--ink-muted)]">
              {studyTarget.isTomorrow
                ? `Persiapan Besok: ${studyTarget.dayName}`
                : `Jadwal Hari Ini: ${studyTarget.dayName}`}
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Kyzamtar Edu
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)] sm:text-base">
              Pilih profil belajar untuk langsung masuk ke misi harian sesuai jadwal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/parent"
              className="brutal-btn bg-[var(--accent-secondary)] text-[#141413] border-[#141413] text-sm"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Dashboard Orang Tua</span>
            </Link>
            <LogoutButton label="Keluar Akun" />
          </div>
        </header>

        <main>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {profiles.map((child) => {
              const targetHref =
                child.uiMode === 'SCHOLAR'
                  ? '/scholar'
                  : `/junior/${child.slug}`;
              const todaySubjects = child.schedules.map((s) => s.subject.name);
              const todaySubjectLabel =
                todaySubjects.length > 0
                  ? todaySubjects.join(', ')
                  : 'Sesuai Bab Aktif';

              return (
                <Link
                  key={child.id}
                  href={targetHref}
                  className="group block focus-visible:outline-none"
                >
                  <BrutalCard className="flex h-full flex-col justify-between p-5 transition-transform group-hover:-translate-y-0.5 group-focus-visible:ring-4 group-focus-visible:ring-[#2563EB]">
                    <div>
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div
                          className="flex h-14 w-14 items-center justify-center rounded-[14px] border-2 border-[#141413] text-2xl font-bold text-[#141413]"
                          style={{ backgroundColor: child.accentColor }}
                        >
                          {child.avatarInitial}
                        </div>
                        <span className="rounded-[6px] border-2 border-[#141413] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-bold text-[#141413]">
                          {child.gradeLabel}
                        </span>
                      </div>

                      <h2 className="text-2xl font-bold">{child.name}</h2>
                      <p className="mt-1 text-sm text-[var(--ink-muted)]">
                        {studyTarget.isTomorrow ? 'Persiapan besok:' : 'Jadwal hari ini:'}{' '}
                        <strong className="text-[var(--ink-primary)]">{todaySubjectLabel}</strong>
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t-2 border-[#141413] pt-3 text-sm font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        {child.uiMode === 'SCHOLAR' ? (
                          <GraduationCap className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                        )}
                        {child.uiMode === 'SCHOLAR' ? 'Mode Scholar' : 'Mode Junior'}
                      </span>
                      <span>
                        {child.uiMode === 'SCHOLAR'
                          ? `Streak ${child.streakDays} hari`
                          : `${child.stars} bintang`}
                      </span>
                    </div>
                  </BrutalCard>
                </Link>
              );
            })}
          </div>
        </main>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#141413] pt-4 text-xs text-[var(--ink-muted)]">
          <span>Akses pribadi keluarga. Video terkurasi tanpa Shorts dan tanpa iklan.</span>
          <Link href="/login" className="font-bold text-[var(--ink-primary)] underline">
            Ganti perangkat default
          </Link>
        </footer>
      </div>
    </ThemeContainer>
  );
}
