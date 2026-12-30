'use client';

import React from 'react';
import { History, ArrowRight } from 'lucide-react';
import { BrutalCard } from '@/components/brutal/BrutalCard';
import { BrutalButton } from '@/components/brutal/BrutalButton';

export interface RecentIncompleteMission {
  id: string;
  missionDate: string;
  chapterId: string;
  chapterTitle: string;
  subjectName: string;
  subChapterTitle: string | null;
  solvedCount: number;
  totalCount: number;
}

export function ResumeMissionBanner({
  incomplete,
  onResume,
}: {
  incomplete: RecentIncompleteMission;
  onResume: (missionId: string) => void;
}) {
  return (
    <section aria-label="Misi sebelumnya belum tuntas">
      <BrutalCard
        flat
        className="flex flex-col gap-3 border-[var(--border-ink)] bg-[var(--accent-secondary)] p-3.5 text-[#141413] sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <History className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="min-w-0 text-sm">
            <p className="font-extrabold">
              Ada misi belum tuntas dari {incomplete.missionDate}
            </p>
            <p className="font-semibold opacity-90">
              {incomplete.subjectName}: {incomplete.chapterTitle}
              {incomplete.subChapterTitle ? ` (${incomplete.subChapterTitle})` : ''} · {incomplete.solvedCount}/{incomplete.totalCount} soal benar
            </p>
          </div>
        </div>
        <BrutalButton
          variant="primary"
          onClick={() => onResume(incomplete.id)}
          className="shrink-0 py-2 px-3.5 text-xs sm:text-sm"
        >
          <span>Lanjutkan</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </BrutalButton>
      </BrutalCard>
    </section>
  );
}

export function SwitchGuardModal({
  open,
  title,
  description,
  stayLabel = 'Tetap di Sini',
  confirmLabel = 'Simpan & Pindah',
  onStay,
  onConfirmSwitch,
}: {
  open: boolean;
  title: string;
  description: string;
  stayLabel?: string;
  confirmLabel?: string;
  onStay: () => void;
  onConfirmSwitch: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="switch-guard-title"
    >
      <BrutalCard className="w-full max-w-md space-y-4 bg-[var(--bg-card)] p-5">
        <div className="space-y-1.5">
          <h2 id="switch-guard-title" className="text-lg font-extrabold text-[var(--ink-primary)]">
            {title}
          </h2>
          <p className="text-sm font-semibold leading-relaxed text-[var(--ink-muted)]">
            {description}
          </p>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <BrutalButton variant="primary" onClick={onStay} className="text-sm">
            {stayLabel}
          </BrutalButton>
          <BrutalButton variant="surface" onClick={onConfirmSwitch} className="text-sm">
            {confirmLabel}
          </BrutalButton>
        </div>
      </BrutalCard>
    </div>
  );
}
