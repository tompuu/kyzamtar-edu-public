'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ShieldCheck,
  RefreshCw,
  Video,
  Activity,
  Trash2,
  History,
  RotateCcw,
  Calendar,
  BookOpen,
  Settings,
  LayoutGrid,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ThemeContainer } from '@/components/brutal/ThemeContainer';
import { BrutalCard } from '@/components/brutal/BrutalCard';
import { BrutalButton } from '@/components/brutal/BrutalButton';
import { BookPhotoUploader } from '@/components/media/BookPhotoUploader';
import { TtsVoiceSettingsBar } from '@/components/media/VoiceControls';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { DAY_NAMES_ID } from '@/lib/curriculum/seed-data';
import type { ChildDTO, MaterialSourceDTO } from '@/lib/types';

type ParentTab = 'ringkasan' | 'jadwal' | 'materi' | 'riwayat';

interface OverviewChild extends ChildDTO {
  missions: Array<{
    id: string;
    title: string;
    status: string;
    sourceMode: string;
    chapter: { id: string; title: string; subject: { name: string } };
    questions: Array<{ id: string; attempts: Array<{ isCorrect: boolean }> }>;
  }>;
  tutorMessages: Array<{
    id: string;
    context?: string;
    role: string;
    content: string;
    createdAt: string;
  }>;
  missionHistory?: Array<{
    id: string;
    missionDate: string;
    title: string;
    status: string;
    sourceMode: string;
    chapterId: string;
    chapterTitle: string;
    subjectName: string;
    subChapterTitle: string | null;
    solvedCount: number;
    totalCount: number;
  }>;
}

interface PendingReset {
  childSlug: 'lutfi' | 'farid' | 'satria';
  childName: string;
  scope: 'MISSION' | 'ALL';
  missionId?: string;
  label: string;
  description: string;
}

const PARENT_TABS: Array<{
  id: ParentTab;
  label: string;
  Icon: typeof LayoutGrid;
}> = [
  { id: 'ringkasan', label: 'Ringkas', Icon: LayoutGrid },
  { id: 'jadwal', label: 'Jadwal', Icon: Calendar },
  { id: 'materi', label: 'Materi', Icon: BookOpen },
  { id: 'riwayat', label: 'Riwayat', Icon: Settings },
];

export function ParentDashboardClient() {
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [children, setChildren] = useState<OverviewChild[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<'lutfi' | 'farid' | 'satria'>(
    'lutfi'
  );
  const [activeTab, setActiveTab] = useState<ParentTab>('ringkasan');
  const [expandedDay, setExpandedDay] = useState<number>(() => {
    const d = new Date().getDay();
    return d === 0 ? 6 : d - 1;
  });
  const [statusMsg, setStatusMsg] = useState('');

  const [ytChapterId, setYtChapterId] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytUrl, setYtUrl] = useState('');
  const [ytSummary, setYtSummary] = useState('');

  const [routerState, setRouterState] = useState<{
    ok?: boolean;
    baseUrl?: string;
    models?: string[];
    error?: string;
  } | null>(null);
  const [routerBusy, setRouterBusy] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<
    'ALL' | 'IN_PROGRESS' | 'COMPLETED'
  >('ALL');
  const [pendingReset, setPendingReset] = useState<PendingReset | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

  const loadOverview = async () => {
    const res = await fetch('/api/admin/overview');
    if (res.status === 403) {
      setUnlocked(false);
      setChecking(false);
      return;
    }
    const json = (await res.json()) as { children?: OverviewChild[] };
    setUnlocked(true);
    setChildren(json.children ?? []);
    setChecking(false);

    const activeChild = (json.children ?? []).find(
      (c) => c.slug === selectedSlug
    );
    const firstChapter = activeChild?.subjects[0]?.chapters[0];
    if (firstChapter && !ytChapterId) {
      setYtChapterId(firstChapter.id);
    }
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectChild = (slug: 'lutfi' | 'farid' | 'satria') => {
    setSelectedSlug(slug);
    const nextChild = children.find((c) => c.slug === slug);
    const firstCh = nextChild?.subjects[0]?.chapters[0];
    setYtChapterId(firstCh?.id ?? '');
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    const res = await fetch('/api/auth/parent-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setPinError(json.error || 'PIN tidak valid.');
      return;
    }
    setPin('');
    await loadOverview();
  };

  const handleExecuteReset = async () => {
    if (!pendingReset) return;
    setResetBusy(true);
    setStatusMsg('Mereset progres belajar...');
    try {
      const res = await fetch('/api/admin/reset-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          childSlug: pendingReset.childSlug,
          scope: pendingReset.scope,
          missionId: pendingReset.missionId,
          resetGate: true,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatusMsg(json.error || 'Gagal mereset progres.');
      } else {
        setStatusMsg(json.message || 'Progres berhasil direset.');
        setPendingReset(null);
        await loadOverview();
      }
    } catch {
      setStatusMsg('Koneksi terputus saat mereset progres.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleScheduleToggle = async (
    targetChild: OverviewChild,
    dayOfWeek: number,
    subjectId: string
  ) => {
    const currentIds = targetChild.schedules
      .filter((s) => s.dayOfWeek === dayOfWeek)
      .map((s) => s.subjectId);
    const nextIds = currentIds.includes(subjectId)
      ? currentIds.filter((id) => id !== subjectId)
      : [...currentIds, subjectId];

    setStatusMsg('Menyimpan jadwal...');
    const res = await fetch('/api/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        childSlug: targetChild.slug,
        dayOfWeek,
        subjectIds: nextIds,
      }),
    });
    if (!res.ok) {
      setStatusMsg('Gagal menyimpan jadwal.');
      return;
    }
    setStatusMsg(`Jadwal hari ${DAY_NAMES_ID[dayOfWeek]} berhasil diperbarui.`);
    await loadOverview();
  };

  const handleActivateChapter = async (
    childSlug: 'lutfi' | 'farid' | 'satria',
    chapterId: string
  ) => {
    setStatusMsg('Mengaktifkan bab...');
    const res = await fetch('/api/chapters/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ childSlug, chapterId }),
    });
    if (!res.ok) {
      setStatusMsg('Gagal mengganti bab aktif.');
      return;
    }
    setStatusMsg('Bab aktif minggu ini berhasil diperbarui.');
    await loadOverview();
  };

  const handleSemesterChange = async (
    childSlug: 'lutfi' | 'farid' | 'satria',
    activeSemester: '1' | '2' | 'all'
  ) => {
    const res = await fetch('/api/admin/semester', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ childSlug, activeSemester }),
    });
    if (res.ok) {
      const label =
        activeSemester === 'all'
          ? 'Semua Semester'
          : `Semester ${activeSemester}`;
      setStatusMsg(`Filter bank soal ${childSlug} diubah ke ${label}.`);
      await loadOverview();
    }
  };

  const handleRegenerateMission = async (
    childSlug: 'lutfi' | 'farid' | 'satria'
  ) => {
    setStatusMsg(`Meracik ulang misi hari ini untuk ${childSlug}...`);
    const res = await fetch(
      `/api/missions/today?child=${childSlug}&regenerate=1`
    );
    if (!res.ok) {
      setStatusMsg('Gagal meracik ulang misi.');
      return;
    }
    setStatusMsg(`Misi baru untuk ${childSlug} sudah siap.`);
    await loadOverview();
  };

  const handleAddYouTube = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('Menyimpan video terkurasi...');
    const res = await fetch('/api/materials/youtube', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chapterId: ytChapterId,
        title: ytTitle,
        url: ytUrl,
        summary: ytSummary,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusMsg(json.error || 'Video ditolak oleh filter.');
      return;
    }
    setYtTitle('');
    setYtUrl('');
    setYtSummary('');
    setStatusMsg('Video YouTube aman berhasil ditambahkan ke bab.');
    await loadOverview();
  };

  const handleDeleteMaterial = async (id: string) => {
    await fetch(`/api/materials/youtube?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await loadOverview();
  };

  const handleTestNineRouter = async () => {
    setRouterBusy(true);
    setRouterState(null);
    try {
      const res = await fetch('/api/admin/ninerouter');
      const json = await res.json();
      setRouterState(json);
    } catch {
      setRouterState({ ok: false, error: 'Gagal menghubungi endpoint server.' });
    } finally {
      setRouterBusy(false);
    }
  };

  const activeChild =
    children.find((c) => c.slug === selectedSlug) ?? children[0] ?? null;
  const allChaptersForChild = activeChild
    ? activeChild.subjects.flatMap((s) =>
        s.chapters.map((ch) => ({
          ...ch,
          subjectName: s.name,
        }))
      )
    : [];

  if (checking) {
    return (
      <ThemeContainer
        theme="scholar-light"
        className="flex items-center justify-center p-6"
      >
        <p className="font-bold">Memeriksa sesi orang tua...</p>
      </ThemeContainer>
    );
  }

  if (!unlocked) {
    return (
      <ThemeContainer
        theme="scholar-light"
        className="flex items-center justify-center p-5"
      >
        <main className="w-full max-w-md">
          <BrutalCard className="p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[7px] border-2 border-[#141413] bg-[var(--accent-secondary)]">
                <ShieldCheck
                  className="h-5 w-5 text-[#141413]"
                  aria-hidden="true"
                />
              </div>
              <div>
                <h1 className="text-xl font-bold">Dashboard Orang Tua</h1>
                <p className="text-xs text-[var(--ink-muted)]">
                  Masukkan PIN untuk mengatur jadwal &amp; materi anak
                </p>
              </div>
            </div>
            <form onSubmit={handleUnlock} className="space-y-4">
              <div>
                <label
                  htmlFor="parent-pin-input"
                  className="mb-1 block text-sm font-bold"
                >
                  PIN Orang Tua
                </label>
                <input
                  id="parent-pin-input"
                  type="password"
                  inputMode="numeric"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Masukkan PIN"
                  className="min-h-[44px] w-full rounded-[7px] border-2 border-[#141413] bg-[var(--bg-card)] px-3.5 py-2.5 text-base"
                />
              </div>
              {pinError && (
                <p
                  role="alert"
                  className="rounded-[7px] border-2 border-[#141413] bg-[var(--state-retry)] px-3 py-2 text-xs font-bold text-[#141413]"
                >
                  {pinError}
                </p>
              )}
              <BrutalButton type="submit" variant="primary" className="w-full">
                Buka Dashboard
              </BrutalButton>
              <Link
                href="/?switch=1"
                className="flex min-h-[44px] items-center justify-center text-xs font-bold underline"
              >
                Kembali ke Pilih Profil
              </Link>
            </form>
          </BrutalCard>
        </main>
      </ThemeContainer>
    );
  }

  const activeMission = activeChild?.missions[0];
  const activeSolved =
    activeMission?.questions.filter((q) =>
      q.attempts.some((a) => a.isCorrect)
    ).length ?? 0;
  const activeTotalQ = activeMission?.questions.length ?? 0;

  return (
    <ThemeContainer theme="scholar-light" className="safe-page-pad sm:p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <header className="flex items-center justify-between gap-2 border-b-2 border-[#141413] pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/?switch=1"
              aria-label="Kembali ke pilih profil"
              className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[7px] border-2 border-[#141413] bg-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold leading-tight sm:text-2xl">
                Dashboard Orang Tua
              </h1>
              <p className="hidden text-xs text-[var(--ink-muted)] sm:block">
                Kontrol jadwal mapel, bab aktif, video YouTube aman, suara guru, dan 9Router
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <BrutalButton
              variant="media"
              size="sm"
              onClick={handleTestNineRouter}
              disabled={routerBusy}
              className="hidden text-xs md:inline-flex"
            >
              <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{routerBusy ? 'Mengecek...' : 'Tes 9Router'}</span>
            </BrutalButton>
            <LogoutButton
              endpoint="/api/auth/parent-pin"
              redirectTo="/"
              label="Kunci"
              iconOnlyMobile
            />
          </div>
        </header>

        {/* Compact Child Switcher + 4-Tab Sticky Navigation */}
        <div className="sticky top-0 z-20 -mx-1 space-y-2.5 bg-[var(--bg-canvas)]/95 px-1 py-2 backdrop-blur-sm">
          <div
            className="grid grid-cols-3 gap-2"
            role="group"
            aria-label="Pilih anak yang diatur"
          >
            {children.map((c) => {
              const isSelected = c.slug === selectedSlug;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => selectChild(c.slug)}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[8px] border-2 border-[#141413] px-2 py-1.5 text-xs font-extrabold transition-colors sm:text-sm ${
                    isSelected
                      ? 'bg-[var(--accent-secondary)] text-[#141413] shadow-[2px_2px_0_#141413]'
                      : 'bg-white text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#141413] text-[11px] font-black text-[#141413]"
                    style={{ backgroundColor: c.accentColor }}
                  >
                    {c.avatarInitial}
                  </span>
                  <span className="truncate">{c.name}</span>
                </button>
              );
            })}
          </div>

          <nav
            role="tablist"
            aria-label="Kategori pengaturan orang tua"
            className="grid grid-cols-4 gap-1.5 rounded-[8px] border-2 border-[#141413] bg-white p-1"
          >
            {PARENT_TABS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[6px] px-1 py-1 text-[11px] font-extrabold transition-colors sm:flex-row sm:gap-1.5 sm:text-xs ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-[#141413]'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[#141413]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {statusMsg && (
          <div
            role="status"
            className="rounded-[7px] border-2 border-[#141413] bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-bold text-[#141413] sm:text-sm"
          >
            {statusMsg}
          </div>
        )}

        {routerState && activeTab !== 'riwayat' && (
          <BrutalCard
            className={`p-3.5 text-xs sm:text-sm ${
              routerState.ok
                ? 'bg-[var(--state-correct)]'
                : 'bg-[var(--state-retry)]'
            } text-[#141413]`}
          >
            <p className="font-bold">
              {routerState.ok
                ? `9Router Terhubung (${routerState.baseUrl})`
                : `9Router Belum Terhubung (${routerState.error || 'cek server'})`}
            </p>
          </BrutalCard>
        )}

        {/* TAB 1: RINGKASAN */}
        {activeTab === 'ringkasan' && activeChild && (
          <div className="space-y-4">
            <BrutalCard className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border-2 border-[#141413] text-lg font-extrabold text-[#141413]"
                    style={{ backgroundColor: activeChild.accentColor }}
                  >
                    {activeChild.avatarInitial}
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold leading-tight">
                      {activeChild.name}
                    </h2>
                    <p className="text-xs font-semibold text-[var(--ink-muted)]">
                      {activeChild.gradeLabel} · {activeChild.stars} Bintang · Streak{' '}
                      {activeChild.streakDays} hari
                    </p>
                  </div>
                </div>
                <span className="rounded-full border-2 border-[#141413] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-extrabold">
                  {activeMission
                    ? `${activeMission.chapter.subject.name} (${activeSolved}/${activeTotalQ})`
                    : 'Belum ada misi'}
                </span>
              </div>

              <div className="mt-4">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Semester Aktif (Bab &amp; Soal)
                </p>
                <div
                  className="grid grid-cols-3 gap-2"
                  role="group"
                  aria-label={`Semester bank soal ${activeChild.name}`}
                >
                  {(
                    [
                      { value: '1', label: 'Sem 1' },
                      { value: '2', label: 'Sem 2' },
                      { value: 'all', label: 'Semua' },
                    ] as const
                  ).map((opt) => {
                    const active =
                      (activeChild.activeSemester ?? '2') === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          handleSemesterChange(activeChild.slug, opt.value)
                        }
                        className={`min-h-[44px] cursor-pointer rounded-[7px] border-2 border-[#141413] px-2 py-1 text-xs font-bold ${
                          active
                            ? 'bg-[var(--accent-primary)] text-[#141413]'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <BrutalButton
                  variant="surface"
                  size="sm"
                  onClick={() => handleRegenerateMission(activeChild.slug)}
                  className="w-full text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Racik Ulang Misi Hari Ini</span>
                </BrutalButton>

                {activeMission && (
                  <BrutalButton
                    variant="surface"
                    size="sm"
                    onClick={() =>
                      setPendingReset({
                        childSlug: activeChild.slug,
                        childName: activeChild.name,
                        scope: 'MISSION',
                        missionId: activeMission.id,
                        label: `Reset Misi Hari Ini (${activeMission.chapter.subject.name})`,
                        description: `Semua percobaan jawaban pada misi "${activeMission.chapter.title}" hari ini akan dihapus dan statusnya kembali ke READY. Status cek pemahaman bab ini juga akan direset.`,
                      })
                    }
                    className="w-full text-xs text-[var(--ink-muted)] hover:text-[#141413]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Misi Hari Ini</span>
                  </BrutalButton>
                )}
              </div>
            </BrutalCard>

            {/* Quick status for other children */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {children
                .filter((c) => c.slug !== activeChild.slug)
                .map((c) => {
                  const m = c.missions[0];
                  const solved =
                    m?.questions.filter((q) =>
                      q.attempts.some((a) => a.isCorrect)
                    ).length ?? 0;
                  const tot = m?.questions.length ?? 0;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectChild(c.slug)}
                      className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 rounded-[8px] border-2 border-[#141413] bg-white px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border-2 border-[#141413] text-xs font-extrabold text-[#141413]"
                          style={{ backgroundColor: c.accentColor }}
                        >
                          {c.avatarInitial}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{c.name}</p>
                          <p className="truncate text-[11px] text-[var(--ink-muted)]">
                            {m
                              ? `${m.chapter.subject.name} (${solved}/${tot})`
                              : 'Belum ada misi'}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-bold underline">
                        Atur
                      </span>
                    </button>
                  );
                })}
            </div>

            <BrutalCard className="p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold sm:text-lg">
                  Chat Guru &amp; Tanya PR Terbaru
                </h2>
                <span className="rounded-full border border-[#141413] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-bold">
                  {activeChild.tutorMessages.length} pesan
                </span>
              </div>
              <p className="mb-3 text-xs text-[var(--ink-muted)]">
                Hingga 8 pesan terakhir (hanya teks, foto mentah tidak disimpan di server).
              </p>
              {activeChild.tutorMessages.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">
                  Belum ada riwayat Tanya PR atau chat guru untuk {activeChild.name}.
                </p>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {activeChild.tutorMessages.map((msg) => {
                    const isHomework = msg.context === 'HOMEWORK_TEMP';
                    const label = isHomework
                      ? 'Tanya PR'
                      : msg.role === 'user'
                        ? activeChild.name
                        : 'Guru AI';
                    return (
                      <div
                        key={msg.id}
                        className="space-y-1 rounded-[6px] border border-[#141413] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span
                            className={`rounded-full border border-[#141413] px-2 py-0.5 text-[10px] font-extrabold text-[#141413] ${
                              isHomework
                                ? 'bg-[var(--accent-secondary)]'
                                : msg.role === 'user'
                                  ? 'bg-white'
                                  : 'bg-[var(--state-correct)]'
                            }`}
                          >
                            {label}
                          </span>
                          <span className="text-[10px] text-[var(--ink-muted)]">
                            {new Date(msg.createdAt).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="whitespace-pre-line leading-relaxed text-[var(--ink-primary)]">
                          {msg.content}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </BrutalCard>
          </div>
        )}

        {/* TAB 2: JADWAL & BAB AKTIF */}
        {activeTab === 'jadwal' && activeChild && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <BrutalCard className="p-4 sm:p-5 lg:col-span-6">
              <h2 className="mb-1 text-base font-bold sm:text-lg">
                Jadwal Mapel Mingguan: {activeChild.name}
              </h2>
              <p className="mb-3 text-xs text-[var(--ink-muted)]">
                Ketuk hari untuk membuka pilihan mapel. Bisa lebih dari 1 mapel per hari.
              </p>

              <div className="space-y-2">
                {DAY_NAMES_ID.map((dayName, idx) => {
                  const activeIds = new Set(
                    activeChild.schedules
                      .filter((s) => s.dayOfWeek === idx)
                      .map((s) => s.subjectId)
                  );
                  const activeNames = activeChild.subjects
                    .filter((s) => activeIds.has(s.id))
                    .map((s) => s.name);
                  const isOpen = expandedDay === idx;
                  return (
                    <div
                      key={dayName}
                      className="overflow-hidden rounded-[7px] border-2 border-[#141413] bg-[var(--bg-subtle)]"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedDay(isOpen ? -1 : idx)}
                        className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold">{dayName}</p>
                          <p className="truncate text-[11px] font-semibold text-[var(--ink-muted)]">
                            {activeNames.length > 0
                              ? activeNames.join(', ')
                              : 'Belum ada mapel dipilih'}
                          </p>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="flex flex-wrap gap-2 border-t-2 border-[#141413]/20 bg-white p-3">
                          {activeChild.subjects.map((subj) => {
                            const picked = activeIds.has(subj.id);
                            return (
                              <button
                                key={subj.id}
                                type="button"
                                aria-pressed={picked}
                                onClick={() =>
                                  handleScheduleToggle(activeChild, idx, subj.id)
                                }
                                className={`min-h-[44px] cursor-pointer rounded-[6px] border-2 border-[#141413] px-3 py-1.5 text-xs font-bold ${
                                  picked
                                    ? 'bg-[var(--accent-primary)] text-[#141413]'
                                    : 'bg-[var(--bg-subtle)] text-[#141413]'
                                }`}
                              >
                                {picked ? '✓ ' : ''}
                                {subj.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </BrutalCard>

            <BrutalCard className="p-4 sm:p-5 lg:col-span-6">
              <h2 className="mb-1 text-base font-bold sm:text-lg">
                Bab Aktif Minggu Ini ({activeChild.name})
              </h2>
              <p className="mb-3 text-xs text-[var(--ink-muted)]">
                Pilih bab yang sedang diajarkan di sekolah untuk tiap mata pelajaran.
              </p>
              <div className="space-y-3">
                {activeChild.subjects.map((subj) => {
                  const activeChapter =
                    subj.chapters.find((ch) => ch.isActiveThisWeek) ??
                    subj.chapters[0];
                  return (
                    <div key={subj.id} className="space-y-1">
                      <label
                        htmlFor={`active-ch-${subj.id}`}
                        className="block text-xs font-bold"
                      >
                        {subj.name}
                      </label>
                      <select
                        id={`active-ch-${subj.id}`}
                        value={activeChapter?.id ?? ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            handleActivateChapter(
                              activeChild.slug,
                              e.target.value
                            );
                          }
                        }}
                        className="h-[44px] w-full cursor-pointer rounded-[7px] border-2 border-[#141413] bg-white px-2.5 text-xs font-semibold text-[#141413]"
                      >
                        {subj.chapters.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            [Sem {ch.semester}] {ch.title}
                            {ch.isActiveThisWeek ? ' (Aktif)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </BrutalCard>
          </div>
        )}

        {/* TAB 3: MATERI (YOUTUBE & FOTO BUKU) */}
        {activeTab === 'materi' && activeChild && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <BrutalCard className="p-4 sm:p-5 lg:col-span-6">
              <h2 className="mb-1 flex items-center gap-2 text-base font-bold sm:text-lg">
                <Video className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Tambah Video YouTube Aman</span>
              </h2>
              <p className="mb-4 text-xs text-[var(--ink-muted)]">
                Diputar di dalam aplikasi tanpa komentar dan otomatis memblokir Shorts.
              </p>

              <form onSubmit={handleAddYouTube} className="space-y-3">
                <div>
                  <label
                    htmlFor="yt-chapter"
                    className="mb-1 block text-xs font-bold"
                  >
                    Target Bab
                  </label>
                  <select
                    id="yt-chapter"
                    value={ytChapterId}
                    onChange={(e) => setYtChapterId(e.target.value)}
                    className="h-[44px] w-full rounded-[7px] border-2 border-[#141413] bg-white px-3 text-xs font-bold"
                  >
                    {allChaptersForChild.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.subjectName}: {ch.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="yt-title"
                    className="mb-1 block text-xs font-bold"
                  >
                    Judul Video
                  </label>
                  <input
                    id="yt-title"
                    required
                    value={ytTitle}
                    onChange={(e) => setYtTitle(e.target.value)}
                    placeholder="Misal: Animasi Perubahan Wujud Zat"
                    className="h-[44px] w-full rounded-[7px] border-2 border-[#141413] bg-white px-3 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="yt-url"
                    className="mb-1 block text-xs font-bold"
                  >
                    Tautan YouTube (watch / youtu.be)
                  </label>
                  <input
                    id="yt-url"
                    required
                    value={ytUrl}
                    onChange={(e) => setYtUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="h-[44px] w-full rounded-[7px] border-2 border-[#141413] bg-white px-3 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="yt-summary"
                    className="mb-1 block text-xs font-bold"
                  >
                    Poin Penting / Transkrip Singkat (opsional)
                  </label>
                  <textarea
                    id="yt-summary"
                    rows={2}
                    value={ytSummary}
                    onChange={(e) => setYtSummary(e.target.value)}
                    placeholder="Membantu Guru AI memahami isi video..."
                    className="w-full rounded-[7px] border-2 border-[#141413] bg-white px-3 py-2 text-xs"
                  />
                </div>

                <BrutalButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="w-full text-xs"
                >
                  Simpan Video ke Bab
                </BrutalButton>
              </form>

              {(() => {
                const savedVideos = allChaptersForChild
                  .flatMap((ch) => (ch.materials ?? []) as MaterialSourceDTO[])
                  .filter((m) => m.type === 'YOUTUBE');
                return (
                  <div className="mt-4 space-y-2 border-t-2 border-[#141413] pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold">
                        Video Tersimpan ({activeChild.name})
                      </p>
                      <span className="rounded-full border border-[#141413] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-bold">
                        {savedVideos.length} video
                      </span>
                    </div>
                    {savedVideos.length === 0 ? (
                      <p className="text-xs text-[var(--ink-muted)]">
                        Belum ada video YouTube tersimpan untuk {activeChild.name}.
                      </p>
                    ) : (
                      <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                        {savedVideos.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-2 rounded-[6px] border border-[#141413] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs"
                          >
                            <span className="truncate font-semibold">
                              {m.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteMaterial(m.id)}
                              aria-label={`Hapus video ${m.title}`}
                              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded text-[#141413] hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </BrutalCard>

            <BrutalCard className="p-4 sm:p-5 lg:col-span-6">
              <h2 className="mb-2 text-base font-bold sm:text-lg">
                Foto Buku Paket / LKS
              </h2>
              <p className="mb-3 text-xs text-[var(--ink-muted)]">
                Foto akan diekstrak menjadi ringkasan teks untuk target bab terpilih di sebelah kiri.
              </p>
              <BookPhotoUploader
                childSlug={activeChild.slug}
                mode="chapter-material"
                chapterId={ytChapterId}
                buttonLabel="Foto Halaman Buku ke Bab Terpilih"
                onExtracted={() => {
                  setStatusMsg(
                    'Ringkasan foto buku berhasil ditambahkan ke bab.'
                  );
                  loadOverview();
                }}
              />

              {(() => {
                const savedPhotos = allChaptersForChild.flatMap((ch) =>
                  ((ch.materials ?? []) as MaterialSourceDTO[])
                    .filter((m) => m.type === 'PHOTO_EXTRACT')
                    .map((m) => ({ ...m, chapterTitle: ch.title }))
                );
                return (
                  <div className="mt-4 space-y-2 border-t-2 border-[#141413] pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold">
                        Catatan Foto Tersimpan
                      </p>
                      <span className="rounded-full border border-[#141413] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-bold">
                        {savedPhotos.length} catatan
                      </span>
                    </div>
                    {savedPhotos.length === 0 ? (
                      <p className="text-xs text-[var(--ink-muted)]">
                        Belum ada catatan ekstraksi foto buku/LKS untuk{' '}
                        {activeChild.name}.
                      </p>
                    ) : (
                      <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                        {savedPhotos.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-start justify-between gap-2 rounded-[6px] border border-[#141413] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <p className="truncate font-bold">{m.title}</p>
                              <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                                Bab: {m.chapterTitle}
                              </p>
                              <p className="line-clamp-2 text-[11px] text-[var(--ink-muted)]">
                                {m.extractedText}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteMaterial(m.id)}
                              aria-label={`Hapus catatan ${m.title}`}
                              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded text-[#141413] hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </BrutalCard>
          </div>
        )}

        {/* TAB 4: RIWAYAT & SISTEM */}
        {activeTab === 'riwayat' && activeChild && (
          <div className="space-y-4">
            <BrutalCard className="p-4 sm:p-5">
              <h2 className="mb-2 flex items-center gap-2 text-base font-bold sm:text-lg">
                <Activity className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Sistem Suara &amp; AI Gateway</span>
              </h2>
              <TtsVoiceSettingsBar />
              <div className="mt-4 flex flex-col gap-2 border-t-2 border-[#141413]/20 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold text-[var(--ink-muted)]">
                  Cek status koneksi gateway AI (9Router) langsung dari VPS.
                </p>
                <BrutalButton
                  variant="media"
                  size="sm"
                  onClick={handleTestNineRouter}
                  disabled={routerBusy}
                  className="text-xs"
                >
                  <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {routerBusy ? 'Mengecek 9Router...' : 'Tes Koneksi 9Router'}
                  </span>
                </BrutalButton>
              </div>
              {routerState && (
                <div
                  className={`mt-3 rounded-[7px] border-2 border-[#141413] p-3 text-xs ${
                    routerState.ok
                      ? 'bg-[var(--state-correct)]'
                      : 'bg-[var(--state-retry)]'
                  } text-[#141413]`}
                >
                  <p className="font-bold">
                    {routerState.ok
                      ? `9Router Terhubung (${routerState.baseUrl})`
                      : `9Router Belum Terhubung (${routerState.error || 'cek server'})`}
                  </p>
                  {routerState.models && routerState.models.length > 0 && (
                    <p className="mt-1">
                      Model tersedia: {routerState.models.slice(0, 12).join(', ')}
                    </p>
                  )}
                </div>
              )}
            </BrutalCard>

            <BrutalCard className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <History className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 className="text-base font-bold sm:text-lg">
                      Riwayat Belajar 30 Hari: {activeChild.name}
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    Pantau misi yang sudah tuntas maupun belum selesai lintas tanggal.
                  </p>
                </div>
                <div
                  className="grid w-full grid-cols-3 gap-1.5 sm:w-auto sm:flex"
                  role="group"
                  aria-label="Filter status riwayat belajar"
                >
                  {(
                    [
                      { value: 'ALL', label: 'Semua' },
                      { value: 'IN_PROGRESS', label: 'Proses' },
                      { value: 'COMPLETED', label: 'Tuntas' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={historyFilter === opt.value}
                      onClick={() => setHistoryFilter(opt.value)}
                      className={`min-h-[44px] cursor-pointer rounded-[6px] border-2 border-[#141413] px-3 py-1 text-xs font-bold ${
                        historyFilter === opt.value
                          ? 'bg-[var(--accent-primary)] text-[#141413]'
                          : 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const allHistory = activeChild.missionHistory ?? [];
                const filtered =
                  historyFilter === 'ALL'
                    ? allHistory
                    : allHistory.filter((h) => h.status === historyFilter);
                if (filtered.length === 0) {
                  return (
                    <p className="rounded-[7px] border-2 border-dashed border-[#141413]/40 bg-[var(--bg-subtle)] p-4 text-xs font-semibold text-[var(--ink-muted)]">
                      Belum ada riwayat misi untuk filter ini.
                    </p>
                  );
                }
                return (
                  <div className="space-y-2">
                    {filtered.map((item) => {
                      const isDone = item.status === 'COMPLETED';
                      const isInProgress = item.status === 'IN_PROGRESS';
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-2 rounded-[8px] border-2 border-[#141413] bg-[var(--bg-subtle)] p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-extrabold">
                                {item.missionDate}
                              </span>
                              <span
                                className={`rounded-full border border-[#141413] px-2 py-0.5 text-[11px] font-bold text-[#141413] ${
                                  isDone
                                    ? 'bg-[var(--state-correct)]'
                                    : isInProgress
                                      ? 'bg-[var(--accent-secondary)]'
                                      : 'bg-white'
                                }`}
                              >
                                {isDone
                                  ? 'Tuntas'
                                  : isInProgress
                                    ? 'Belum Tuntas'
                                    : 'Siap'}
                              </span>
                              <span className="text-xs font-bold text-[var(--ink-muted)]">
                                {item.solvedCount}/{item.totalCount} benar
                              </span>
                            </div>
                            <p className="text-sm font-bold leading-snug">
                              {item.subjectName}: {item.chapterTitle}
                            </p>
                            {item.subChapterTitle && (
                              <p className="text-xs text-[var(--ink-muted)]">
                                Sub-bab: {item.subChapterTitle}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingReset({
                                childSlug: activeChild.slug,
                                childName: activeChild.name,
                                scope: 'MISSION',
                                missionId: item.id,
                                label: `Reset Misi ${item.missionDate}`,
                                description: `Percobaan jawaban pada misi "${item.chapterTitle}" (${item.missionDate}) akan dihapus dan statusnya dikembalikan ke READY.`,
                              })
                            }
                            className="flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border-2 border-[#141413] bg-white px-3 py-1.5 text-xs font-bold text-[#141413] hover:bg-[var(--state-retry)]"
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Reset</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <div className="mt-5 flex flex-col gap-2 border-t-2 border-[#141413]/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold text-[var(--ink-muted)]">
                  Reset total akan menghapus seluruh misi, jawaban, chat guru, bintang, dan streak {activeChild.name}.
                </p>
                <BrutalButton
                  variant="surface"
                  size="sm"
                  onClick={() =>
                    setPendingReset({
                      childSlug: activeChild.slug,
                      childName: activeChild.name,
                      scope: 'ALL',
                      label: `Reset Total Progres ${activeChild.name}`,
                      description: `Tindakan ini permanen. Seluruh riwayat misi, jawaban soal, status cek pemahaman, pesan tutor, bintang, dan streak milik ${activeChild.name} akan dikembalikan ke nol.`,
                    })
                  }
                  className="shrink-0 border-[#141413] bg-[var(--state-retry)] text-xs text-[#141413]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Total {activeChild.name}</span>
                </BrutalButton>
              </div>
            </BrutalCard>
          </div>
        )}
      </div>

      {pendingReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
        >
          <BrutalCard className="w-full max-w-md space-y-4 bg-[var(--bg-card)] p-5">
            <div className="space-y-1.5">
              <h2
                id="reset-confirm-title"
                className="text-lg font-extrabold text-[#141413]"
              >
                {pendingReset.label}
              </h2>
              <p className="text-sm font-medium leading-relaxed text-[var(--ink-muted)]">
                {pendingReset.description}
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <BrutalButton
                variant="surface"
                size="sm"
                disabled={resetBusy}
                onClick={() => setPendingReset(null)}
                className="text-xs"
              >
                Batal
              </BrutalButton>
              <BrutalButton
                variant="primary"
                size="sm"
                disabled={resetBusy}
                onClick={handleExecuteReset}
                className="bg-[var(--state-retry)] text-xs text-[#141413]"
              >
                {resetBusy ? 'Mereset...' : 'Ya, Reset Sekarang'}
              </BrutalButton>
            </div>
          </BrutalCard>
        </div>
      )}
    </ThemeContainer>
  );
}
