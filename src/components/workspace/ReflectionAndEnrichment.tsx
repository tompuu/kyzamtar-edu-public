'use client';

import React, { useMemo, useState } from 'react';
import { Award, RotateCcw, Sparkles, CheckCircle2, Coffee } from 'lucide-react';
import { BrutalCard } from '@/components/brutal/BrutalCard';
import { BrutalButton } from '@/components/brutal/BrutalButton';
import { SpeakButton } from '@/components/media/VoiceControls';
import {
  buildReflectionSummary,
  type EnrichmentQuestion,
  type ReflectionQuestionStat,
} from '@/lib/ai/enrichment';
import type { UiMode } from '@/lib/curriculum/seed-data';

type BonusPhase = 'REFLECTION' | 'REVIEW' | 'REST' | 'ENRICHMENT' | 'DONE';

export function ReflectionAndEnrichment({
  childSlug,
  childName,
  uiMode,
  chapterId,
  chapterTitle,
  subChapterTitle,
  stats,
}: {
  childSlug: 'farid' | 'lutfi' | 'satria';
  childName: string;
  uiMode: UiMode;
  chapterId: string;
  chapterTitle: string;
  subChapterTitle?: string;
  stats: ReflectionQuestionStat[];
}) {
  const isJunior = uiMode === 'JUNIOR';
  const topicTitle = subChapterTitle || chapterTitle;

  const summary = useMemo(
    () =>
      buildReflectionSummary({
        childName,
        uiMode,
        topicTitle,
        stats,
      }),
    [childName, uiMode, topicTitle, stats]
  );

  const [phase, setPhase] = useState<BonusPhase>('REFLECTION');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [questions, setQuestions] = useState<EnrichmentQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'correct' | 'retry'; text: string } | null>(null);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  const startEnrichment = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/missions/enrichment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          childSlug,
          chapterId,
          subChapterTitle,
        }),
      });
      const json = (await res.json()) as {
        questions?: EnrichmentQuestion[];
        error?: string;
      };
      if (!res.ok || !json.questions || json.questions.length === 0) {
        setError(json.error || 'Soal pengayaan belum bisa dimuat.');
        return;
      }
      setQuestions(json.questions);
      setIdx(0);
      setPicked('');
      setFeedback(null);
      setSolvedIds([]);
      setPhase('ENRICHMENT');
    } catch {
      setError('Koneksi sempat terputus. Coba tekan lagi sebentar ya.');
    } finally {
      setBusy(false);
    }
  };

  const current = questions[idx] ?? null;

  const answerEnrichment = (option: string) => {
    if (!current) return;
    setPicked(option);
    if (option === current.correctAnswer) {
      setFeedback({ kind: 'correct', text: current.explanation });
      setSolvedIds((prev) =>
        prev.includes(current.id) ? prev : [...prev, current.id]
      );
    } else {
      setFeedback({
        kind: 'retry',
        text: `Belum tepat. Petunjuk: ${current.hint}`,
      });
    }
  };

  if (phase === 'REST') {
    return (
      <BrutalCard className="space-y-3 bg-[var(--state-correct)] p-5 text-[#141413]">
        <div className="flex items-center gap-2">
          <Coffee className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h3 className="text-lg font-extrabold">Misi Wajib Hari Ini Tuntas!</h3>
        </div>
        <p className="text-sm font-medium leading-relaxed">
          Hebat, {childName}! Kamu sudah menyelesaikan 10 soal wajib untuk &ldquo;{topicTitle}&rdquo;. Istirahat dulu ya, sampai jumpa di sesi berikutnya.
        </p>
        <div className="flex flex-wrap gap-2">
          <BrutalButton
            variant="surface"
            onClick={() => setPhase('REFLECTION')}
            className="text-xs"
          >
            Kembali ke Refleksi Guru
          </BrutalButton>
        </div>
      </BrutalCard>
    );
  }

  if (phase === 'REVIEW') {
    return (
      <BrutalCard className="space-y-4 p-5" aria-label="Ulasan singkat guru">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h3 className="text-base font-extrabold">Ulasan Singkat Guru</h3>
          </div>
          {isJunior && <SpeakButton text={summary.reviewNote} label="Bacakan" />}
        </div>
        <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
          {summary.reviewNote}
        </p>
        <div className="flex flex-wrap gap-2">
          <BrutalButton variant="primary" disabled={busy} onClick={startEnrichment}>
            {busy ? 'Menyiapkan Pengayaan...' : 'Coba Pengayaan (+1 Level)'}
          </BrutalButton>
          <BrutalButton variant="surface" onClick={() => setPhase('REST')}>
            Cukup Dulu, Istirahat
          </BrutalButton>
        </div>
      </BrutalCard>
    );
  }

  if (phase === 'DONE') {
    return (
      <BrutalCard className="space-y-3 bg-[var(--state-correct)] p-5 text-[#141413]">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h3 className="text-lg font-extrabold">Bonus Pengayaan Tuntas!</h3>
        </div>
        <p className="text-sm font-medium leading-relaxed">
          Luar biasa, {childName}! Selain 10 soal wajib, kamu juga menyelesaikan seluruh {questions.length} tantangan pengayaan untuk &ldquo;{topicTitle}&rdquo;.
        </p>
      </BrutalCard>
    );
  }

  if (phase === 'ENRICHMENT' && current) {
    return (
      <BrutalCard className="space-y-4 p-5" aria-label="Tantangan pengayaan opsional">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#141413] bg-[var(--accent-primary)] px-3 py-1 text-xs font-extrabold text-[#141413]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {current.levelLabel} · {idx + 1} dari {questions.length}
          </span>
          <button
            type="button"
            onClick={() => setPhase('REST')}
            className="min-h-[36px] cursor-pointer text-xs font-bold underline underline-offset-4 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            Berhenti & Istirahat
          </button>
        </div>

        <p className="text-base font-extrabold leading-relaxed">{current.prompt}</p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {current.options.map((opt) => {
            const isPicked = picked === opt;
            const variant =
              isPicked && feedback
                ? feedback.kind === 'correct'
                  ? 'correct'
                  : 'retry'
                : 'surface';
            return (
              <BrutalButton
                key={opt}
                variant={variant}
                onClick={() => answerEnrichment(opt)}
                className="justify-start text-left text-sm leading-snug"
              >
                {opt}
              </BrutalButton>
            );
          })}
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-[10px] border-2 border-[#141413] p-3.5 text-sm font-medium text-[#141413] ${
              feedback.kind === 'correct'
                ? 'bg-[var(--state-correct)]'
                : 'bg-[var(--state-retry)]'
            }`}
          >
            <p>{feedback.text}</p>
            {feedback.kind === 'correct' && (
              <div className="mt-3">
                {idx + 1 < questions.length ? (
                  <BrutalButton
                    variant="surface"
                    onClick={() => {
                      setIdx((i) => i + 1);
                      setPicked('');
                      setFeedback(null);
                    }}
                    className="py-2 text-xs"
                  >
                    Lanjut Tantangan Berikutnya
                  </BrutalButton>
                ) : (
                  <BrutalButton
                    variant="primary"
                    onClick={() => setPhase('DONE')}
                    className="py-2 text-xs"
                  >
                    Selesai Pengayaan ({solvedIds.length}/{questions.length})
                  </BrutalButton>
                )}
              </div>
            )}
          </div>
        )}
      </BrutalCard>
    );
  }

  return (
    <BrutalCard className="space-y-4 border-[3px] p-5" aria-label="Refleksi bersama guru sebelum pengayaan">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[var(--border-ink)] pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#141413] bg-[var(--state-correct)] px-3 py-1 text-xs font-extrabold text-[#141413]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Misi Wajib 10/10 Tuntas!
          </span>
          <h3 className="mt-2 text-lg font-extrabold">
            Jeda Refleksi Bersama Guru
          </h3>
        </div>
        {isJunior && <SpeakButton text={summary.greeting} label="Bacakan Pesan Guru" />}
      </div>

      <div className="rounded-[12px] border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)] p-3.5 text-sm leading-relaxed">
        <span className="mb-1 block text-xs font-extrabold opacity-80">Guru Privat</span>
        <p>{summary.greeting}</p>
        <p className="mt-2 text-xs font-semibold text-[var(--ink-muted)]">
          Langsung benar di percobaan pertama: {summary.firstTryCount} dari {summary.total} soal.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-xs font-bold text-[#9b1c1c]">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <BrutalButton variant="primary" disabled={busy} onClick={startEnrichment}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {busy ? 'Menyiapkan 5 Soal...' : 'Coba Pengayaan Opsional (+1 Level)'}
        </BrutalButton>
        <BrutalButton variant="surface" onClick={() => setPhase('REVIEW')}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Ulangi Bagian yang Bingung
        </BrutalButton>
        <BrutalButton variant="surface" onClick={() => setPhase('REST')}>
          <Coffee className="h-4 w-4" aria-hidden="true" />
          Cukup Dulu, Istirahat
        </BrutalButton>
      </div>
    </BrutalCard>
  );
}
