'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  MessageCircleQuestion,
  Send,
  Sparkles,
} from 'lucide-react';
import { BrutalCard } from '@/components/brutal/BrutalCard';
import { BrutalButton } from '@/components/brutal/BrutalButton';
import {
  SpeakButton,
  VoiceInputButton,
} from '@/components/media/VoiceControls';
import {
  buildInitialObservationGreeting,
  type ComprehensionStage,
} from '@/lib/ai/comprehension';
import type { UiMode } from '@/lib/curriculum/seed-data';

export type LearningStep = 'MATERI' | 'CEK_PEMAHAMAN' | 'LATIHAN';

export function LearningWorkflowStepper({
  step,
  quizUnlocked,
  onSelectStep,
}: {
  step: LearningStep;
  quizUnlocked: boolean;
  onSelectStep: (target: LearningStep) => void;
}) {
  const items: Array<{
    key: LearningStep;
    label: string;
    shortLabel: string;
    Icon: typeof BookOpen;
    disabled: boolean;
  }> = [
    {
      key: 'MATERI',
      label: '1. Materi',
      shortLabel: '1. Materi',
      Icon: BookOpen,
      disabled: false,
    },
    {
      key: 'CEK_PEMAHAMAN',
      label: '2. Cek Pemahaman',
      shortLabel: '2. Cek',
      Icon: MessageCircleQuestion,
      disabled: false,
    },
    {
      key: 'LATIHAN',
      label: '3. Latihan 10 Soal',
      shortLabel: '3. Latihan',
      Icon: quizUnlocked ? CheckCircle2 : Lock,
      disabled: !quizUnlocked,
    },
  ];

  return (
    <nav aria-label="Tahap alur belajar wajib" className="grid grid-cols-3 gap-2">
      {items.map((item) => {
        const active = step === item.key;
        const done =
          (item.key === 'MATERI' && (step === 'CEK_PEMAHAMAN' || step === 'LATIHAN')) ||
          (item.key === 'CEK_PEMAHAMAN' && quizUnlocked);
        const { Icon } = item;
        return (
          <button
            key={item.key}
            type="button"
            disabled={item.disabled}
            aria-current={active ? 'step' : undefined}
            onClick={() => onSelectStep(item.key)}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border-2 border-[var(--border-ink)] px-2 py-2 text-xs font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] sm:text-sm ${
              active
                ? 'bg-[var(--accent-primary)] text-[#141413]'
                : done
                  ? 'cursor-pointer bg-[var(--state-correct)] text-[#141413]'
                  : item.disabled
                    ? 'cursor-not-allowed bg-[var(--bg-subtle)] text-[var(--ink-muted)] opacity-75'
                    : 'cursor-pointer bg-[var(--bg-card)] text-[var(--ink-primary)]'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap sm:hidden">{item.shortLabel}</span>
            <span className="hidden truncate sm:inline">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export interface GateMessage {
  role: 'assistant' | 'user';
  content: string;
}

export function ComprehensionGate({
  childSlug,
  childName,
  uiMode,
  chapterId,
  chapterTitle,
  subChapterId,
  subChapterTitle,
  completedCount = 0,
  totalCount = 0,
  onReadyForQuiz,
  onBackToMaterial,
}: {
  childSlug: 'farid' | 'lutfi' | 'satria';
  childName: string;
  uiMode: UiMode;
  chapterId: string;
  chapterTitle: string;
  subChapterId?: string;
  subChapterTitle?: string;
  completedCount?: number;
  totalCount?: number;
  onReadyForQuiz: (observationMessages: GateMessage[]) => void;
  onBackToMaterial: () => void;
}) {
  const topicTitle = subChapterTitle || chapterTitle;
  const isJunior = uiMode === 'JUNIOR';
  const [stage, setStage] = useState<ComprehensionStage>('INITIAL');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<GateMessage[]>([]);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, busy]);

  useEffect(() => {
    setStage('INITIAL');
    setReady(false);
    setInput('');
    setMessages([
      {
        role: 'assistant',
        content: buildInitialObservationGreeting({
          childName,
          uiMode,
          topicTitle,
        }),
      },
    ]);
  }, [childName, uiMode, topicTitle, chapterId, subChapterId]);

  const sendObservation = async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: clean }]);
    try {
      const res = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          childSlug,
          chapterId,
          context: `CHECK:${chapterId}:${subChapterId ?? 'all'}`,
          mode: 'COMPREHENSION_CHECK',
          subChapterTitle,
          comprehensionStage: stage,
          message: clean,
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        readyForQuiz?: boolean;
        nextStage?: ComprehensionStage;
      };
      const reply =
        json.reply ||
        'Guru sedang memeriksa jawabanmu. Coba ceritakan satu poin penting dari materi tadi ya.';
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      if (json.nextStage) setStage(json.nextStage);
      if (json.readyForQuiz) setReady(true);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'Koneksi sempat terputus. Coba tekan atau tulis lagi satu hal yang kamu pahami dari materi ini.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const lastAssistant = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant')?.content;

  const initialOptions = [
    { label: 'Sudah paham!', value: 'Saya sudah paham materi ini.' },
    {
      label: 'Masih ragu sedikit',
      value: 'Saya masih ragu sedikit pada bagian materi ini.',
    },
    { label: 'Belum paham', value: 'Saya belum paham, tolong jelaskan lagi.' },
  ];

  const clarifyOptions = isJunior
    ? [
        { label: 'Jelaskan pakai contoh', value: 'Tolong jelaskan pakai contoh sehari-hari.' },
        { label: 'Ada kata yang bingung', value: 'Saya bingung kata atau istilah sulit di materi ini.' },
        { label: 'Ulangi pelan-pelan', value: 'Tolong ulangi inti materi ini pelan-pelan.' },
      ]
    : [
        { label: 'Contoh kasus nyata', value: 'Berikan contoh kasus nyata untuk konsep ini.' },
        { label: 'Bedakan istilah sulit', value: 'Jelaskan ulang istilah sulit atau konsep yang mirip.' },
        { label: 'Uji pemahamanku', value: 'Ajukan pertanyaan pemantik untuk menguji pemahamanku.' },
      ];

  return (
    <BrutalCard className="space-y-4 p-5" aria-label="Cek pemahaman bersama guru">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#141413] bg-[var(--accent-secondary)] px-3 py-1 text-xs font-extrabold text-[#141413]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Observasi Guru Sebelum Latihan
          </span>
          <h3 className="mt-2 text-lg font-extrabold">
            Cek Pemahaman: {topicTitle}
          </h3>
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            Latihan 10 soal masih disembunyikan sampai guru memastikan kamu siap.
          </p>
        </div>
        {isJunior && lastAssistant && (
          <SpeakButton text={lastAssistant} label="Bacakan Pesan Guru" iconOnly />
        )}
      </div>

      <div
        ref={logRef}
        className="min-h-[220px] max-h-[52dvh] space-y-2.5 overflow-y-auto pr-1"
        role="log"
        aria-live="polite"
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`rounded-[12px] border-2 border-[var(--border-ink)] p-3 text-sm leading-relaxed ${
              msg.role === 'assistant'
                ? 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                : 'ml-6 bg-[var(--accent-secondary)] font-semibold text-[#141413]'
            }`}
          >
            <span className="mb-1 block text-xs font-extrabold opacity-80">
              {msg.role === 'assistant' ? 'Guru Privat' : childName}
            </span>
            <p className="whitespace-pre-line">{msg.content}</p>
          </div>
        ))}
      </div>

      {!ready ? (
        <div className="space-y-3">
          {stage === 'INITIAL' && (
            <div className="flex flex-wrap gap-2">
              {initialOptions.map((opt) => (
                <BrutalButton
                  key={opt.label}
                  variant="surface"
                  disabled={busy}
                  onClick={() => sendObservation(opt.value)}
                  className="text-xs sm:text-sm"
                >
                  {opt.label}
                </BrutalButton>
              ))}
            </div>
          )}

          {stage === 'CLARIFY' && (
            <div className="flex flex-wrap gap-2">
              {clarifyOptions.map((opt) => (
                <BrutalButton
                  key={opt.label}
                  variant="surface"
                  disabled={busy}
                  onClick={() => sendObservation(opt.value)}
                  className="text-xs sm:text-sm"
                >
                  {opt.label}
                </BrutalButton>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendObservation(input);
            }}
            className="flex items-end gap-2"
          >
            {isJunior && stage !== 'INITIAL' && (
              <VoiceInputButton
                compact
                label="Ceritakan Pakai Suara"
                onTranscript={(spoken) => {
                  if (busy) {
                    setInput(spoken);
                    return;
                  }
                  sendObservation(spoken);
                }}
              />
            )}
            <label htmlFor="check-understanding-input" className="sr-only">
              Ceritakan pemahaman atau bagian yang belum jelas
            </label>
            <input
              id="check-understanding-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                stage === 'VERIFY'
                  ? isJunior
                    ? 'Tulis atau rekam 1 hal yang kamu ingat...'
                    : 'Tulis 1-2 kalimat simpulan konsep utamanya...'
                  : 'Atau tulis bagian yang masih kurang jelas...'
              }
              className="min-h-[44px] min-w-0 flex-1 rounded-[10px] border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            />
            <BrutalButton
              type="submit"
              variant="primary"
              size="icon"
              disabled={busy || !input.trim()}
              aria-label="Kirim jawaban cek pemahaman"
              className="shrink-0"
            >
              <Send className="h-5 w-5" aria-hidden="true" />
            </BrutalButton>
          </form>

          <div className="pt-1">
            <button
              type="button"
              onClick={onBackToMaterial}
              className="min-h-[44px] cursor-pointer text-xs font-bold underline underline-offset-4 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              Kembali lihat video & materi dulu
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-[12px] border-2 border-[#141413] bg-[var(--state-correct)] p-4 text-[#141413]">
          <p className="text-sm font-extrabold">
            {totalCount > 0 && completedCount >= totalCount
              ? `Observasi selesai! Semua ${totalCount} soal inti juga sudah tuntas.`
              : totalCount > 0 && completedCount > 0
                ? `Observasi selesai! Kamu sudah menuntaskan ${completedCount} dari ${totalCount} soal inti.`
                : `Observasi selesai! Guru menyatakan ${childName} siap mengerjakan ${totalCount || 10} soal inti.`}
          </p>
          <BrutalButton
            variant="primary"
            onClick={() => onReadyForQuiz(messages)}
            className="w-full sm:w-auto"
          >
            {totalCount > 0 && completedCount >= totalCount
              ? 'Lihat Refleksi & Pengayaan'
              : totalCount > 0 && completedCount > 0
                ? `Lanjutkan ${totalCount - completedCount} Soal Sisa`
                : `Mulai ${totalCount || 10} Soal Inti`}
          </BrutalButton>
        </div>
      )}
    </BrutalCard>
  );
}
