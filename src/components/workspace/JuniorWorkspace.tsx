'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  LogOut,
  BookOpen,
  Camera,
  Trophy,
  Star,
  Send,
  Lightbulb,
  Clock,
} from 'lucide-react';
import { ThemeContainer } from '@/components/brutal/ThemeContainer';
import { BrutalCard } from '@/components/brutal/BrutalCard';
import { BrutalButton } from '@/components/brutal/BrutalButton';
import { BrutalProgress } from '@/components/brutal/BrutalProgress';
import { SafeYouTubePlayer } from '@/components/media/SafeYouTubePlayer';
import { RuangMuridResources } from '@/components/media/RuangMuridResources';
import {
  ComprehensionGate,
  LearningWorkflowStepper,
  type LearningStep,
} from '@/components/workspace/ComprehensionGate';
import { ReflectionAndEnrichment } from '@/components/workspace/ReflectionAndEnrichment';
import {
  ResumeMissionBanner,
  SwitchGuardModal,
  type RecentIncompleteMission,
} from '@/components/workspace/SwitchGuardModal';
import {
  SpeakButton,
  VoiceInputButton,
} from '@/components/media/VoiceControls';
import { BookPhotoUploader } from '@/components/media/BookPhotoUploader';
import { getStudyTargetDayParts } from '@/lib/curriculum/seed-data';
import type {
  ChildDTO,
  MissionDTO,
  SubChapterModuleDTO,
  SubChapterVideoDTO,
} from '@/lib/types';

type JuniorTab = 'misi' | 'pr' | 'stiker';

export function JuniorWorkspace({
  slug,
  isPersonalDevice = false,
}: {
  slug: 'lutfi' | 'farid';
  isPersonalDevice?: boolean;
}) {
  const [tab, setTab] = useState<JuniorTab>('misi');
  const [child, setChild] = useState<ChildDTO | null>(null);
  const [mission, setMission] = useState<MissionDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [questionIdx, setQuestionIdx] = useState(0);
  const [feedback, setFeedback] = useState<{
    kind: 'correct' | 'retry';
    text: string;
  } | null>(null);
  const [answeredCorrectIds, setAnsweredCorrectIds] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState('');
  const [stars, setStars] = useState(0);
  const [selectedSubId, setSelectedSubId] = useState<string>('');
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [showChapterFallbackVid, setShowChapterFallbackVid] = useState(false);
  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const [scheduleMode, setScheduleMode] = useState<'today' | 'tomorrow' | undefined>(
    undefined
  );
  const [learningStep, setLearningStep] = useState<LearningStep>('MATERI');
  const [quizUnlocked, setQuizUnlocked] = useState(false);
  const [recentIncomplete, setRecentIncomplete] =
    useState<RecentIncompleteMission | null>(null);
  const [pendingSwitchAction, setPendingSwitchAction] = useState<{
    title: string;
    description: string;
    stayLabel?: string;
    confirmLabel?: string;
    run: () => void;
  } | null>(null);
  const reflectionRef = useRef<HTMLDivElement | null>(null);
  const prevCompletedRef = useRef<number>(0);

  const gateKey = (chapterId: string, subId?: string) =>
    `kyzamtar_gate:${slug}:${chapterId}:${subId || 'all'}`;

  const [tutorInput, setTutorInput] = useState('');
  const [tutorReply, setTutorReply] = useState('');
  const [tutorMessages, setTutorMessages] = useState<
    Array<{ role: 'user' | 'assistant'; content: string }>
  >([]);
  const [tutorBusy, setTutorBusy] = useState(false);
  const tutorLogRef = useRef<HTMLDivElement | null>(null);
  const [prGuideText, setPrGuideText] = useState('');
  const [breakAlert, setBreakAlert] = useState(false);

  useEffect(() => {
    if (tutorLogRef.current) {
      tutorLogRef.current.scrollTop = tutorLogRef.current.scrollHeight;
    }
  }, [tutorMessages, tutorBusy]);

  const loadMission = async (
    overrideChapterId?: string,
    overrideTarget?: 'today' | 'tomorrow',
    overrideSubChapterId?: string,
    resumeMissionId?: string
  ) => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ child: slug });
      if (overrideChapterId) qs.set('chapterId', overrideChapterId);
      if (overrideSubChapterId) qs.set('subChapterId', overrideSubChapterId);
      if (resumeMissionId) qs.set('resumeMissionId', resumeMissionId);
      const effectiveTarget = overrideTarget ?? scheduleMode;
      if (effectiveTarget && !resumeMissionId) qs.set('target', effectiveTarget);
      const res = await fetch(`/api/missions/today?${qs.toString()}`);
      const json = (await res.json()) as {
        mission?: MissionDTO;
        child?: ChildDTO;
        recentIncomplete?: RecentIncompleteMission | null;
        comprehensionPassedKeys?: string[];
        error?: string;
      };
      if (!res.ok || !json.mission || !json.child) {
        setError(json.error || 'Misi hari ini belum siap.');
        return;
      }
      setChild(json.child);
      setMission(json.mission);
      setRecentIncomplete(json.recentIncomplete ?? null);
      const subs = json.mission.chapter.subChapters ?? [];
      const matchedSub =
        overrideSubChapterId === 'all'
          ? null
          : overrideSubChapterId
            ? subs.find((s) => s.id === overrideSubChapterId)
            : (subs.find((s) => s.title === json.mission?.subChapterTitle) ??
              subs[0]);
      setSelectedSubId(
        overrideSubChapterId === 'all'
          ? 'all'
          : (matchedSub?.id ?? (subs.length > 0 ? subs[0].id : 'all'))
      );
      setActiveVideoIdx(0);
      setShowChapterFallbackVid(false);
      setStars(json.child.stars);
      const solved = json.mission.questions
        .filter((q) => q.attempts.some((a) => a.isCorrect))
        .map((q) => q.id);
      setAnsweredCorrectIds(solved);
      const anyAttempt = json.mission.questions.some((q) => q.attempts.length > 0);
      const dbGateKey = `${json.mission.chapterId}:${matchedSub?.id || 'all'}`;
      const dbGatePassed = (json.comprehensionPassedKeys ?? []).includes(dbGateKey);
      let unlocked = anyAttempt || dbGatePassed;
      if (!unlocked) {
        try {
          unlocked =
            window.localStorage.getItem(
              gateKey(json.mission.chapterId, matchedSub?.id)
            ) === '1';
        } catch {
          unlocked = false;
        }
      }
      setQuizUnlocked(unlocked);
      setLearningStep(unlocked ? 'LATIHAN' : 'MATERI');
      const firstUnsolved = json.mission.questions.findIndex(
        (q) => !solved.includes(q.id)
      );
      setQuestionIdx(firstUnsolved >= 0 ? firstUnsolved : 0);
      setFeedback(null);
      setSelectedOption('');
      const initialGreeting = `Halo ${json.child.name}. Kita belajar ${
        /^bab\b|^chapter\b/i.test(json.mission.chapter.title)
          ? json.mission.chapter.title
          : `bab ${json.mission.chapter.title}`
      } hari ini. Baca pelan-pelan atau tekan tombol Putar Suara Guru.`;
      setTutorReply(initialGreeting);
      setTutorMessages([{ role: 'assistant', content: initialGreeting }]);
    } catch {
      setError('Gagal memuat misi belajar. Periksa koneksi internetmu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMission();
    const timer = setTimeout(() => setBreakAlert(true), 25 * 60 * 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const currentQuestion = mission?.questions[questionIdx] ?? null;
  const options: string[] = currentQuestion
    ? JSON.parse(currentQuestion.optionsJson || '[]')
    : [];
  const chapterSubChapters = mission?.chapter.subChapters ?? [];
  const activeSubChapter =
    selectedSubId === 'all'
      ? null
      : (chapterSubChapters.find((s) => s.id === selectedSubId) ?? null);
  const subVideos: SubChapterVideoDTO[] = activeSubChapter
    ? JSON.parse(activeSubChapter.videosJson || '[]')
    : [];
  const subModules: SubChapterModuleDTO[] = activeSubChapter
    ? JSON.parse(activeSubChapter.modulesJson || '[]')
    : [];
  const chapterVideos =
    mission?.chapter.materials.filter((m) => m.type === 'YOUTUBE' && m.youtubeId) ??
    [];
  const youtubeMaterials = activeSubChapter
    ? subVideos.length > 0
      ? subVideos.map((v) => ({
          title: `${v.webUrl?.includes('kemendikdasmen') ? '[Kemendikdasmen] ' : ''}${v.title}`,
          youtubeId: v.youtubeId,
          allowShorts: false,
        }))
      : showChapterFallbackVid
        ? chapterVideos
        : []
    : chapterVideos;
  const currentVideo = youtubeMaterials[activeVideoIdx] ?? youtubeMaterials[0] ?? null;

  const submitAnswer = async (option: string) => {
    if (!currentQuestion) return;
    setSelectedOption(option);
    try {
      const res = await fetch('/api/missions/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          selectedAnswer: option,
        }),
      });
      const json = (await res.json()) as {
        isCorrect: boolean;
        explanation?: string;
        hint?: string;
        stars: number;
      };
      if (!res.ok) return;

      setStars(json.stars);
      if (json.isCorrect) {
        setFeedback({
          kind: 'correct',
          text: json.explanation || 'Benar sekali! Bintangmu bertambah satu.',
        });
        setTutorReply(json.explanation || 'Bagus sekali, jawabanmu tepat!');
        setAnsweredCorrectIds((prev) =>
          prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
        );
      } else {
        setFeedback({
          kind: 'retry',
          text: json.hint || 'Hampir tepat! Yuk coba baca petunjuk ini.',
        });
        setTutorReply(json.hint || 'Hampir tepat! Kita coba sekali lagi bersama.');
      }
    } catch {
      setFeedback({
        kind: 'retry',
        text: 'Jawaban belum tersimpan. Coba tekan sekali lagi.',
      });
    }
  };

  const askTutor = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || !mission) return;
    if (tutorBusy) {
      setTutorInput(clean);
      return;
    }
    setTutorBusy(true);
    setTutorInput('');
    setTutorMessages((prev) => [...prev, { role: 'user', content: clean }]);
    try {
      const allDone =
        mission.questions.length > 0 &&
        answeredCorrectIds.length >= mission.questions.length;
      const res = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          childSlug: slug,
          chapterId: mission.chapterId,
          questionId: allDone ? undefined : currentQuestion?.id,
          context:
            !allDone && currentQuestion
              ? `MISSION:${currentQuestion.id}`
              : `GENERAL:${mission.chapterId}`,
          message: clean,
        }),
      });
      const json = (await res.json()) as { reply?: string; error?: string };
      const replyText =
        json.reply || json.error || 'Coba tanyakan lagi sebentar lagi ya.';
      setTutorReply(replyText);
      setTutorMessages((prev) => [
        ...prev,
        { role: 'assistant', content: replyText },
      ]);
    } catch {
      const errReply = 'Koneksi ke guru AI terputus sementara.';
      setTutorReply(errReply);
      setTutorMessages((prev) => [
        ...prev,
        { role: 'assistant', content: errReply },
      ]);
    } finally {
      setTutorBusy(false);
    }
  };

  const completedCount = answeredCorrectIds.length;
  const totalCount = mission?.questions.length ?? 0;

  const requestSwitch = (run: () => void) => {
    const inQuizProgress =
      totalCount > 0 && completedCount > 0 && completedCount < totalCount;
    const inComprehension = learningStep === 'CEK_PEMAHAMAN';
    if (!inQuizProgress && !inComprehension) {
      run();
      return;
    }
    setPendingSwitchAction({
      title: inComprehension
        ? 'Sesi cek pemahaman belum selesai'
        : 'Pindah ke pelajaran lain?',
      description: inComprehension
        ? 'Kamu sedang di tahap cek pemahaman. Progres jawabanmu sebelumnya tetap aman tersimpan. Mau pindah sekarang?'
        : `Kamu baru menuntaskan ${completedCount} dari ${totalCount} soal di bab ini. Semua jawabanmu sudah tersimpan dan bisa dilanjutkan lagi nanti.`,
      run,
    });
  };

  useEffect(() => {
    const justFinishedAll =
      learningStep === 'LATIHAN' &&
      totalCount > 0 &&
      completedCount === totalCount &&
      prevCompletedRef.current < totalCount;
    prevCompletedRef.current = completedCount;
    if (justFinishedAll) {
      reflectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [completedCount, totalCount, learningStep]);
  const studyTarget = getStudyTargetDayParts(new Date(), scheduleMode);
  const todayScheduledSubjectIds = new Set(
    (child?.schedules ?? [])
      .filter((s) => s.dayOfWeek === studyTarget.dayOfWeek)
      .map((s) => s.subjectId)
  );
  const todayScheduledSubjects = (child?.subjects ?? []).filter((s) =>
    todayScheduledSubjectIds.has(s.id)
  );

  return (
    <ThemeContainer theme="junior" className="safe-bottom-content">
      <header className="safe-top-bar sticky top-0 z-20 border-b-[2.5px] border-[#141413] bg-[var(--accent-secondary)] pb-3 text-[#141413]">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          {isPersonalDevice ? (
            <button
              type="button"
              aria-label="Keluar akun perangkat"
              onClick={() =>
                setPendingSwitchAction({
                  title: 'Keluar dari perangkat ini?',
                  description:
                    'Semua progres dan bintang sudah tersimpan di server. Kamu akan kembali ke halaman login.',
                  stayLabel: 'Batal',
                  confirmLabel: 'Ya, Keluar',
                  run: async () => {
                    await fetch('/api/auth/family', { method: 'DELETE' });
                    window.location.href = '/login';
                  },
                })
              }
              className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-2 border-[#141413] bg-white px-3 py-2 text-xs font-extrabold text-[#141413]"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          ) : (
            <Link
              href="/?switch=1"
              aria-label="Ganti profil belajar"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[12px] border-2 border-[#141413] bg-white px-3 py-2 text-xs font-extrabold text-[#141413]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Ganti Profil</span>
            </Link>
          )}
          <div className="min-w-0 flex-1">
            <BrutalProgress
              current={completedCount}
              total={Math.max(totalCount, 1)}
              label={`Progres misi ${completedCount} dari ${totalCount}`}
              showValue
            />
          </div>
          <nav
            aria-label="Navigasi belajar desktop"
            className="hidden shrink-0 items-center gap-1 rounded-[12px] border-2 border-[#141413] bg-white p-1 md:flex"
          >
            <button
              type="button"
              onClick={() => setTab('misi')}
              aria-current={tab === 'misi' ? 'page' : undefined}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] px-3 text-xs font-extrabold transition-colors ${
                tab === 'misi'
                  ? 'bg-[var(--accent-primary)] text-[#141413]'
                  : 'text-[#141413] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Misi</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('pr')}
              aria-current={tab === 'pr' ? 'page' : undefined}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] px-3 text-xs font-extrabold transition-colors ${
                tab === 'pr'
                  ? 'bg-[var(--accent-primary)] text-[#141413]'
                  : 'text-[#141413] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tanya PR</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('stiker')}
              aria-current={tab === 'stiker' ? 'page' : undefined}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] px-3 text-xs font-extrabold transition-colors ${
                tab === 'stiker'
                  ? 'bg-[var(--accent-primary)] text-[#141413]'
                  : 'text-[#141413] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Stiker</span>
            </button>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#141413] bg-white px-3 py-1.5 font-bold text-sm">
            <Star className="h-4 w-4 fill-[#FFD43B] text-[#141413]" aria-hidden="true" />
            <span>{stars}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5">
        {breakAlert && (
          <BrutalCard className="mb-4 flex flex-wrap items-center justify-between gap-3 bg-[var(--accent-media)] p-4 text-[#141413]">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Sudah 25 menit belajar. Istirahat mata sebentar dan minum air yuk.</span>
            </div>
            <BrutalButton
              variant="surface"
              size="sm"
              onClick={() => setBreakAlert(false)}
              className="text-sm"
            >
              Siap, Lanjut
            </BrutalButton>
          </BrutalCard>
        )}

        {loading && (
          <BrutalCard className="p-6 text-center">
            <p className="text-lg font-bold">Guru AI sedang menyiapkan misi hari ini...</p>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">Tunggu sebentar ya.</p>
          </BrutalCard>
        )}

        {!loading && error && (
          <BrutalCard className="bg-[var(--state-retry)] p-6 text-[#141413]">
            <p className="text-lg font-bold">Belum bisa membuka misi</p>
            <p className="mt-1 text-sm">{error}</p>
            <BrutalButton
              variant="surface"
              onClick={() => loadMission()}
              className="mt-4"
            >
              Coba Lagi
            </BrutalButton>
          </BrutalCard>
        )}

        {!loading && !error && mission && child && (
          <>
            {tab === 'misi' && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  {recentIncomplete && recentIncomplete.id !== mission.id && (
                    <ResumeMissionBanner
                      incomplete={recentIncomplete}
                      onResume={(missionId) =>
                        requestSwitch(() => loadMission(undefined, undefined, undefined, missionId))
                      }
                    />
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-muted)]">
                        {child.name} | {mission.chapter.subject.name}
                      </p>
                      <h1 className="text-2xl font-bold leading-snug">
                        {mission.chapter.title}
                      </h1>
                    </div>
                    <BrutalButton
                      variant="surface"
                      size="sm"
                      onClick={() => setShowAllSubjects((v) => !v)}
                      className="text-sm"
                    >
                      {showAllSubjects ? 'Tutup Mapel' : 'Belajar Mapel Lain'}
                    </BrutalButton>
                  </div>

                  {showAllSubjects && (
                    <BrutalCard flat className="space-y-3 p-4">
                      <div>
                        <p className="mb-2 text-sm font-bold">Pilih mapel untuk latihan:</p>
                        <div className="flex flex-wrap gap-2">
                          {child.subjects.map((subj) => {
                            const semPref = child.activeSemester ?? '2';
                            const semPool =
                              semPref === 'all'
                                ? subj.chapters
                                : subj.chapters.filter((c) => String(c.semester) === semPref);
                            const pool = semPool.length > 0 ? semPool : subj.chapters;
                            const active =
                              pool.find((c) => c.isActiveThisWeek) ?? pool[0];
                            if (!active) return null;
                            const isCurrent = mission.chapter.subject.id === subj.id;
                            return (
                              <BrutalButton
                                key={subj.id}
                                variant={isCurrent ? 'secondary' : 'surface'}
                                size="sm"
                                onClick={() => {
                                  requestSwitch(() => {
                                    setShowAllSubjects(false);
                                    loadMission(active.id);
                                  });
                                }}
                                className="text-sm"
                              >
                                {subj.name}
                              </BrutalButton>
                            );
                          })}
                        </div>
                      </div>
                      {(() => {
                        const currentSubj = child.subjects.find(
                          (s) => s.id === mission.chapter.subject.id
                        );
                        if (!currentSubj || currentSubj.chapters.length === 0) return null;
                        const semPref = child.activeSemester ?? '2';
                        const filtered =
                          semPref === 'all'
                            ? currentSubj.chapters
                            : currentSubj.chapters.filter((c) => String(c.semester) === semPref);
                        const shownChapters =
                          filtered.length > 0 ? filtered : currentSubj.chapters;
                        const semTag =
                          semPref === 'all' ? 'Semua Semester' : `Semester ${semPref}`;
                        return (
                          <div>
                            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                              Bab {currentSubj.name} - {semTag} ({shownChapters.length} bab):
                            </p>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {shownChapters.map((ch) => (
                                <button
                                  key={ch.id}
                                  type="button"
                                  onClick={() => {
                                    requestSwitch(() => {
                                      setShowAllSubjects(false);
                                      loadMission(ch.id);
                                    });
                                  }}
                                  className={`min-h-[44px] cursor-pointer rounded-[12px] border-2 border-[#141413] px-3 py-2 text-left text-xs font-bold ${
                                    mission.chapterId === ch.id
                                      ? 'bg-[var(--accent-primary)] text-[#141413]'
                                      : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
                                  }`}
                                >
                                  <span className="mr-1.5 rounded-[5px] border border-[#141413] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px]">
                                    Sem {ch.semester}
                                  </span>
                                  {ch.title}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </BrutalCard>
                  )}

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-[var(--ink-muted)]">
                        {studyTarget.isTomorrow
                          ? `Persiapan Besok (${studyTarget.dayName}):`
                          : `Jadwal Hari Ini (${studyTarget.dayName}):`}
                      </p>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            requestSwitch(() => {
                              setScheduleMode('today');
                              loadMission(undefined, 'today');
                            })
                          }
                          aria-pressed={!studyTarget.isTomorrow}
                          className={`min-h-[44px] rounded-full border-2 border-[#141413] px-3.5 text-xs font-bold ${
                            !studyTarget.isTomorrow
                              ? 'bg-[var(--accent-primary)] text-[#141413]'
                              : 'bg-white text-[#141413]'
                          }`}
                        >
                          Hari Ini
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestSwitch(() => {
                              setScheduleMode('tomorrow');
                              loadMission(undefined, 'tomorrow');
                            })
                          }
                          aria-pressed={studyTarget.isTomorrow}
                          className={`min-h-[44px] rounded-full border-2 border-[#141413] px-3.5 text-xs font-bold ${
                            studyTarget.isTomorrow
                              ? 'bg-[var(--accent-primary)] text-[#141413]'
                              : 'bg-white text-[#141413]'
                          }`}
                        >
                          Besok
                        </button>
                      </div>
                    </div>
                    {todayScheduledSubjects.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {todayScheduledSubjects.map((subj) => {
                          const semPref = child.activeSemester ?? '2';
                          const semPool =
                            semPref === 'all'
                              ? subj.chapters
                              : subj.chapters.filter((c) => String(c.semester) === semPref);
                          const pool = semPool.length > 0 ? semPool : subj.chapters;
                          const activeCh =
                            pool.find((c) => c.isActiveThisWeek) ?? pool[0];
                          if (!activeCh) return null;
                          const isCurrent = mission.chapter.subject.id === subj.id;
                          return (
                            <BrutalButton
                              key={subj.id}
                              variant={isCurrent ? 'secondary' : 'surface'}
                              size="sm"
                              onClick={() => requestSwitch(() => loadMission(activeCh.id))}
                              className="text-xs"
                            >
                              {subj.name}
                            </BrutalButton>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {(() => {
                    const currentSubj = child.subjects.find(
                      (s) => s.id === mission.chapter.subject.id
                    );
                    const allSubjChapters = currentSubj?.chapters ?? [];
                    const semPref = child.activeSemester ?? '2';
                    const filteredBySem =
                      semPref === 'all'
                        ? allSubjChapters
                        : allSubjChapters.filter((c) => String(c.semester) === semPref);
                    const subjChapters =
                      filteredBySem.length > 0 ? filteredBySem : allSubjChapters;
                    const sem2Chapters = subjChapters.filter((c) => c.semester === 2);
                    const sem1Chapters = subjChapters.filter((c) => c.semester === 1);
                    if (allSubjChapters.length <= 1) return null;
                    return (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="junior-chapter-select"
                            className="text-xs font-extrabold text-[var(--ink-muted)]"
                          >
                            Pilih Bab
                          </label>
                          <select
                            id="junior-chapter-select"
                            value={mission.chapterId}
                            onChange={(e) => {
                              const nextChId = e.target.value;
                              requestSwitch(() => {
                                setSelectedSubId('');
                                loadMission(nextChId);
                              });
                            }}
                            className="h-[44px] w-full cursor-pointer truncate rounded-[12px] border-[3px] border-[#141413] bg-[var(--bg-card)] px-3 text-sm font-bold text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
                          >
                            {sem2Chapters.length > 0 && (
                              <optgroup label="Semester 2">
                                {sem2Chapters.map((ch) => (
                                  <option key={ch.id} value={ch.id}>
                                    {ch.title}
                                    {ch.isActiveThisWeek ? ' (Aktif)' : ''}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {sem1Chapters.length > 0 && (
                              <optgroup label="Semester 1">
                                {sem1Chapters.map((ch) => (
                                  <option key={ch.id} value={ch.id}>
                                    {ch.title}
                                    {ch.isActiveThisWeek ? ' (Aktif)' : ''}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                        </div>

                        {chapterSubChapters.length > 0 && (
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="junior-subchapter-select"
                              className="text-xs font-extrabold text-[var(--ink-muted)]"
                            >
                              Pilih Sub-bab ({chapterSubChapters.length})
                            </label>
                            <select
                              id="junior-subchapter-select"
                              value={selectedSubId}
                              onChange={(e) => {
                                const nextSub = e.target.value;
                                requestSwitch(() => {
                                  setSelectedSubId(nextSub);
                                  loadMission(mission.chapterId, undefined, nextSub || undefined);
                                });
                              }}
                              className="h-[44px] w-full cursor-pointer truncate rounded-[12px] border-[3px] border-[#141413] bg-[var(--bg-card)] px-3 text-sm font-bold text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
                            >
                              {chapterSubChapters.map((sc) => {
                                const vCount = (() => {
                                  try {
                                    return (JSON.parse(sc.videosJson || '[]') as unknown[]).length;
                                  } catch {
                                    return 0;
                                  }
                                })();
                                const parts: string[] = [];
                                if (vCount > 0) parts.push(`${vCount} vid`);
                                else parts.push('modul');
                                if (sc.questionCount > 0) parts.push(`${sc.questionCount} soal`);
                                return (
                                  <option key={sc.id} value={sc.id}>
                                    {sc.title} ({parts.join(' · ')})
                                  </option>
                                );
                              })}
                              <option value="all">Semua Sub-bab Bab Ini</option>
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <LearningWorkflowStepper
                    step={learningStep}
                    quizUnlocked={quizUnlocked}
                    onSelectStep={(target) => {
                      if (target === 'LATIHAN' && !quizUnlocked) return;
                      setLearningStep(target);
                    }}
                  />

                  {learningStep === 'MATERI' && (
                    <>
                      {currentVideo ? (
                        <section aria-label="Video pembelajaran" className="space-y-2">
                          {youtubeMaterials.length > 1 && (
                            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Pilih video sub-bab">
                              {youtubeMaterials.map((vid, idx) => (
                                <button
                                  key={`${vid.youtubeId}-${idx}`}
                                  type="button"
                                  role="tab"
                                  aria-selected={idx === activeVideoIdx}
                                  onClick={() => setActiveVideoIdx(idx)}
                                  className={`min-h-[34px] cursor-pointer rounded-full border-2 border-[#141413] px-3 py-1 text-xs font-bold ${
                                    idx === activeVideoIdx
                                      ? 'bg-[var(--accent-primary)] text-[#141413]'
                                      : 'bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                                  }`}
                                >
                                  Video {idx + 1}
                                </button>
                              ))}
                            </div>
                          )}
                          <SafeYouTubePlayer
                            key={currentVideo.youtubeId ?? currentVideo.title}
                            title={currentVideo.title}
                            youtubeId={currentVideo.youtubeId}
                            allowShorts={currentVideo.allowShorts}
                          />
                        </section>
                      ) : (
                        <BrutalCard flat className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-subtle)] p-4">
                          <div className="min-w-0">
                            <p className="text-sm font-bold">
                              {activeSubChapter
                                ? `Sub-bab "${activeSubChapter.title}" Belum Ada Video Khusus`
                                : 'Video Materi Belum Ada di Bab Ini'}
                            </p>
                            <p className="text-xs text-[var(--ink-muted)]">
                              {activeSubChapter
                                ? 'Di Ruang Murid, sub-bab ini tersedia dalam bentuk modul PDF / Gim Edukasi di bawah. Kamu tetap bisa membuka video bab induk bila perlu.'
                                : 'Coba pindah ke bab atau sub-bab yang bertanda video, atau minta Bapak tambahkan di Dashboard Orang Tua.'}
                            </p>
                          </div>
                          {activeSubChapter && chapterVideos.length > 0 ? (
                            <BrutalButton
                              variant="media"
                              size="sm"
                              onClick={() => setShowChapterFallbackVid(true)}
                              className="text-xs"
                            >
                              Putar Video Bab Induk
                            </BrutalButton>
                          ) : (
                            <BrutalButton
                              variant="media"
                              size="sm"
                              onClick={() => setShowAllSubjects(true)}
                              className="text-xs"
                            >
                              Pilih Mapel Bervideo
                            </BrutalButton>
                          )}
                        </BrutalCard>
                      )}

                      {mission && (
                        <RuangMuridResources
                          materials={mission.chapter.materials}
                          subChapterModules={subModules}
                        />
                      )}

                      <BrutalCard flat className="flex flex-wrap items-center justify-between gap-3 bg-[var(--accent-secondary)] p-4 text-[#141413]">
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold">
                            Sudah selesai menyimak materi ini?
                          </p>
                          <p className="text-xs font-medium">
                            Soal 10 latihan akan terbuka setelah guru mengecek pemahamanmu.
                          </p>
                        </div>
                        <BrutalButton
                          variant="primary"
                          onClick={() => setLearningStep('CEK_PEMAHAMAN')}
                        >
                          Lanjut Cek Pemahaman
                        </BrutalButton>
                      </BrutalCard>
                    </>
                  )}

                  {learningStep === 'CEK_PEMAHAMAN' && mission && (
                    <ComprehensionGate
                      childSlug={slug}
                      childName={child.name}
                      uiMode="JUNIOR"
                      chapterId={mission.chapterId}
                      chapterTitle={mission.chapter.title}
                      subChapterId={activeSubChapter?.id}
                      subChapterTitle={activeSubChapter?.title}
                      completedCount={completedCount}
                      totalCount={totalCount}
                      onBackToMaterial={() => setLearningStep('MATERI')}
                      onReadyForQuiz={(obsMessages) => {
                        try {
                          window.localStorage.setItem(
                            gateKey(mission.chapterId, activeSubChapter?.id),
                            '1'
                          );
                        } catch {
                          // Ignore storage errors.
                        }
                        fetch('/api/missions/comprehension-pass', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            childSlug: slug,
                            chapterId: mission.chapterId,
                            subChapterId: activeSubChapter?.id,
                          }),
                        }).catch(() => {
                          // Local storage fallback keeps flow unblocked offline.
                        });
                        const remaining = Math.max(totalCount - completedCount, 0);
                        const bridgeReply =
                          totalCount > 0 && completedCount >= totalCount
                            ? `Hebat, ${child.name}! Semua ${totalCount} soal inti sudah kamu tuntaskan. Yuk cek refleksi di layar, ulangi soal yang ingin dibahas, atau coba tantangan pengayaan di sini.`
                            : completedCount > 0
                              ? `Mantap, ${child.name}! Kamu sudah menuntaskan ${completedCount} dari ${totalCount} soal inti. Yuk lanjut selesaikan ${remaining} soal sisanya ya. Kalau ragu, tanya di sini.`
                              : `Mantap, ${child.name}! Tadi di sesi cek pemahaman kamu sudah menangkap poin pentingnya. Sekarang kita lanjut ke ${totalCount || 10} soal inti ya. Kalau ada nomor yang bikin ragu, langsung tanya atau pencet tombol suara di sini.`;
                        const recentObs = obsMessages.slice(-3);
                        setTutorReply(bridgeReply);
                        setTutorMessages([
                          ...recentObs,
                          { role: 'assistant', content: bridgeReply },
                        ]);
                        setQuizUnlocked(true);
                        setLearningStep('LATIHAN');
                      }}
                    />
                  )}

                  {learningStep === 'LATIHAN' &&
                    totalCount > 0 &&
                    completedCount === totalCount &&
                    mission && (
                      <div ref={reflectionRef}>
                        <ReflectionAndEnrichment
                          childSlug={slug}
                          childName={child.name}
                          uiMode="JUNIOR"
                          chapterId={mission.chapterId}
                          chapterTitle={mission.chapter.title}
                          subChapterTitle={activeSubChapter?.title}
                          stats={mission.questions.map((q) => ({
                            prompt: q.prompt,
                            conceptTag: q.conceptTag,
                            attemptsCount: Math.max(q.attempts.length, 1),
                            solved: answeredCorrectIds.includes(q.id),
                          }))}
                        />
                      </div>
                    )}

                  {learningStep === 'LATIHAN' && quizUnlocked && currentQuestion && (
                    <BrutalCard className="p-5">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border-2 border-[#141413] bg-[var(--accent-secondary)] px-3 py-1 text-xs font-extrabold text-[#141413]">
                          Soal {questionIdx + 1} dari {totalCount}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setLearningStep('MATERI')}
                            className="inline-flex min-h-[44px] cursor-pointer items-center px-1 text-xs font-bold underline underline-offset-4 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                          >
                            Lihat Video Lagi
                          </button>
                          <SpeakButton
                            text={currentQuestion.prompt}
                            label="Bacakan Soal"
                          />
                        </div>
                      </div>

                      <div
                        className="mb-4 grid grid-cols-5 gap-2 sm:flex sm:flex-wrap sm:gap-1.5"
                        role="navigation"
                        aria-label="Navigasi nomor soal"
                      >
                        {mission.questions.map((q, idx) => {
                          const isCurrent = idx === questionIdx;
                          const isSolved = answeredCorrectIds.includes(q.id);
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                setQuestionIdx(idx);
                                setFeedback(null);
                                setSelectedOption('');
                              }}
                              aria-label={`Buka soal ${idx + 1}${isSolved ? ' (sudah benar)' : ''}`}
                              aria-current={isCurrent ? 'step' : undefined}
                              className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-[10px] border-2 border-[#141413] px-2 text-xs font-extrabold ${
                                isCurrent
                                  ? 'bg-[var(--accent-primary)] text-[#141413] shadow-[2px_2px_0_#141413]'
                                  : isSolved
                                    ? 'bg-[var(--state-correct)] text-[#141413]'
                                    : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
                              }`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>

                      {currentQuestion.visualHint && (
                        <div className="mb-3 inline-block rounded-[12px] border-2 border-[#141413] bg-[var(--bg-subtle)] px-3 py-1.5 text-sm font-bold">
                          {currentQuestion.visualHint}
                        </div>
                      )}

                      <p className="mb-4 text-lg font-extrabold leading-relaxed">
                        {currentQuestion.prompt}
                      </p>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {options.map((opt) => {
                          const isPicked = selectedOption === opt;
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
                              onClick={() => submitAnswer(opt)}
                              className="justify-start text-left text-base leading-snug"
                            >
                              {opt}
                            </BrutalButton>
                          );
                        })}
                      </div>

                      {feedback && (
                        <div
                          role="status"
                          className={`mt-4 rounded-[14px] border-2 border-[#141413] p-3.5 text-sm font-bold text-[#141413] ${
                            feedback.kind === 'correct'
                              ? 'bg-[var(--state-correct)]'
                              : 'bg-[var(--state-retry)]'
                          }`}
                        >
                          <p>{feedback.text}</p>
                        </div>
                      )}

                      <div className="mt-4 grid grid-cols-2 gap-2 border-t-2 border-[#141413]/20 pt-3">
                        <BrutalButton
                          variant="surface"
                          size="sm"
                          disabled={questionIdx <= 0}
                          onClick={() => {
                            setQuestionIdx((i) => Math.max(0, i - 1));
                            setFeedback(null);
                            setSelectedOption('');
                          }}
                          className="text-xs sm:text-sm"
                        >
                          <span className="sm:hidden">Sebelumnya</span>
                          <span className="hidden sm:inline">Soal Sebelumnya</span>
                        </BrutalButton>
                        <BrutalButton
                          variant={feedback?.kind === 'correct' ? 'primary' : 'surface'}
                          size="sm"
                          disabled={questionIdx + 1 >= totalCount}
                          onClick={() => {
                            setQuestionIdx((i) => Math.min(totalCount - 1, i + 1));
                            setFeedback(null);
                            setSelectedOption('');
                          }}
                          className="text-xs sm:text-sm"
                        >
                          <span className="sm:hidden">
                            {feedback?.kind === 'correct' ? 'Berikutnya' : 'Lewati'}
                          </span>
                          <span className="hidden sm:inline">
                            {feedback?.kind === 'correct'
                              ? 'Soal Berikutnya'
                              : 'Lewati / Soal Berikutnya'}
                          </span>
                        </BrutalButton>
                      </div>
                    </BrutalCard>
                  )}
                </div>

                <aside className="space-y-4 lg:col-span-5">
                  {learningStep === 'LATIHAN' && (
                  <BrutalCard className="p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-2 border-[#141413] bg-[var(--accent-primary)] font-bold text-base text-[#141413]">
                          G
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-bold leading-tight">
                            Guru Privat {child.name}
                          </h2>
                          <p className="truncate text-xs font-bold text-[var(--ink-muted)]">
                            {totalCount > 0 && completedCount >= totalCount
                              ? 'Diskusi bebas pasca-latihan'
                              : 'Siap membantu langkah demi langkah'}
                          </p>
                        </div>
                      </div>
                      <SpeakButton text={tutorReply} label="Putar Suara Guru" iconOnly />
                    </div>

                    <div
                      ref={tutorLogRef}
                      role="log"
                      aria-live="polite"
                      className="mb-3 min-h-[120px] max-h-[52dvh] space-y-2.5 overflow-y-auto pr-1"
                    >
                      {tutorMessages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`rounded-[14px] border-2 border-[#141413] p-3 text-sm font-bold leading-relaxed ${
                            msg.role === 'assistant'
                              ? 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                              : 'ml-5 bg-[var(--accent-secondary)] text-[#141413]'
                          }`}
                        >
                          <span className="mb-1 block text-xs font-extrabold opacity-75">
                            {msg.role === 'assistant' ? 'Guru Privat' : child.name}
                          </span>
                          <p className="whitespace-pre-line">{msg.content}</p>
                        </div>
                      ))}
                      {tutorBusy && (
                        <div className="rounded-[14px] border-2 border-dashed border-[#141413] bg-[var(--bg-subtle)] p-3 text-xs font-bold text-[var(--ink-muted)]">
                          Guru sedang membaca dan menyiapkan jawaban...
                        </div>
                      )}
                    </div>

                    {!(totalCount > 0 && completedCount >= totalCount) && (
                      <div className="mb-2.5">
                        <BrutalButton
                          variant="surface"
                          size="sm"
                          onClick={() =>
                            askTutor('Tolong kasih satu petunjuk kecil saja untuk soal ini.')
                          }
                          disabled={tutorBusy}
                          className="text-xs"
                        >
                          <Lightbulb className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Minta Petunjuk</span>
                        </BrutalButton>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        askTutor(tutorInput);
                      }}
                      className="flex items-center gap-2"
                    >
                      <VoiceInputButton
                        compact
                        label="Tekan dan Jawab Pakai Suara"
                        onTranscript={(spoken) => askTutor(spoken)}
                      />
                      <label htmlFor="jr-tutor-input" className="sr-only">
                        Tulis pesan untuk Guru AI
                      </label>
                      <input
                        id="jr-tutor-input"
                        type="text"
                        value={tutorInput}
                        onChange={(e) => setTutorInput(e.target.value)}
                        placeholder={
                          totalCount > 0 && completedCount >= totalCount
                            ? 'Ngobrol atau tanya apa saja...'
                            : 'Ketik pertanyaan...'
                        }
                        className="h-[44px] min-w-0 flex-1 rounded-[14px] border-2 border-[#141413] bg-[var(--bg-card)] px-3 text-sm font-semibold"
                      />
                      <BrutalButton
                        type="submit"
                        variant="primary"
                        size="icon"
                        disabled={tutorBusy || !tutorInput.trim()}
                        aria-label="Kirim pertanyaan"
                        className="shrink-0"
                      >
                        <Send className="h-5 w-5" aria-hidden="true" />
                      </BrutalButton>
                    </form>
                  </BrutalCard>
                  )}

                  <BrutalCard flat className="p-4">
                    <h3 className="mb-2 text-base font-bold">Ringkasan Konsep Bab</h3>
                    <div className="space-y-1.5 text-sm font-semibold leading-relaxed text-[var(--ink-muted)] whitespace-pre-line">
                      {mission.chapter.coreConceptsMd}
                    </div>
                  </BrutalCard>
                </aside>
              </div>
            )}

            {tab === 'pr' && (
              <div className="mx-auto max-w-3xl space-y-4">
                <BrutalCard className="p-5 sm:p-6">
                  <h1 className="text-2xl font-bold">Tanya PR Pakai Kamera</h1>
                  <p className="mt-1 mb-4 text-sm font-semibold text-[var(--ink-muted)]">
                    Foto soal PR kamu dari buku. Guru AI akan membaca dan membimbing langkah pertamanya tanpa langsung membocorkan jawaban.
                  </p>
                  <BookPhotoUploader
                    childSlug={slug}
                    mode="homework-chat"
                    buttonLabel="Ambil Foto PR"
                    onExtracted={(txt) => setPrGuideText(txt)}
                  />
                </BrutalCard>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <BrutalCard flat className="bg-[var(--bg-subtle)] p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-muted)]">
                      Langkah 1
                    </p>
                    <p className="mt-1 text-sm font-bold">Foto Jelas</p>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--ink-muted)]">
                      Pastikan cahaya terang dan tulisan soal tidak buram atau miring.
                    </p>
                  </BrutalCard>
                  <BrutalCard flat className="bg-[var(--bg-subtle)] p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-muted)]">
                      Langkah 2
                    </p>
                    <p className="mt-1 text-sm font-bold">Guru AI Baca</p>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--ink-muted)]">
                      Foto dikompres otomatis lalu dianalisis langkah demi langkah.
                    </p>
                  </BrutalCard>
                  <BrutalCard flat className="bg-[var(--bg-subtle)] p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-muted)]">
                      Langkah 3
                    </p>
                    <p className="mt-1 text-sm font-bold">Dapat Petunjuk</p>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--ink-muted)]">
                      Bimbingan ramah dan tombol suara untuk membantu kamu menjawab sendiri.
                    </p>
                  </BrutalCard>
                </div>

                {prGuideText && (
                  <BrutalCard className="bg-[var(--accent-secondary)] p-5 text-[#141413]">
                    <h2 className="mb-2 text-lg font-bold">Bimbingan Guru AI</h2>
                    <p className="mb-3 text-base font-bold leading-relaxed whitespace-pre-line">
                      {prGuideText}
                    </p>
                    <SpeakButton text={prGuideText} label="Bacakan Bimbingan" />
                  </BrutalCard>
                )}
              </div>
            )}

            {tab === 'stiker' && (
              <div className="mx-auto max-w-3xl space-y-4">
                <BrutalCard className="p-6 text-center">
                  <h1 className="text-2xl font-bold">Koleksi Bintang {child.name}</h1>
                  <p className="mt-2 text-4xl font-extrabold tabular-nums">{stars} Bintang</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--ink-muted)]">
                    Kebiasaan belajar berturut-turut: {child.streakDays} hari
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-2.5">
                    {[
                      {
                        label: 'Bintang Pertama',
                        hint: '1 bintang',
                        unlocked: stars >= 1,
                      },
                      {
                        label: 'Jagoan Misi',
                        hint: '10 bintang',
                        unlocked: stars >= 10,
                      },
                      {
                        label: 'Rajin 3 Hari',
                        hint: '3 hari beruntun',
                        unlocked: child.streakDays >= 3,
                      },
                    ].map((badge) => (
                      <div
                        key={badge.label}
                        className={`rounded-[12px] border-2 border-[#141413] p-3 text-center ${
                          badge.unlocked
                            ? 'bg-[var(--accent-secondary)] text-[#141413]'
                            : 'border-dashed bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                        }`}
                      >
                        <Star
                          className={`mx-auto h-6 w-6 ${
                            badge.unlocked
                              ? 'fill-white text-[#141413]'
                              : 'text-[var(--ink-muted)]'
                          }`}
                          aria-hidden="true"
                        />
                        <p className="mt-1.5 text-xs font-extrabold leading-tight">
                          {badge.label}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold">
                          {badge.unlocked ? 'Terbuka!' : badge.hint}
                        </p>
                      </div>
                    ))}
                  </div>

                  {stars === 0 && (
                    <div className="mt-4 space-y-2.5">
                      <p className="text-xs font-bold text-[var(--ink-muted)]">
                        Selesaikan soal pertamamu hari ini untuk membuka stiker bintang!
                      </p>
                      <BrutalButton
                        variant="primary"
                        size="sm"
                        onClick={() => setTab('misi')}
                      >
                        Mulai Misi Hari Ini
                      </BrutalButton>
                    </div>
                  )}
                </BrutalCard>

                <BrutalCard flat className="p-5">
                  <h2 className="mb-3 text-lg font-bold">Daftar Mapel Aktif Minggu Ini</h2>
                  <ul className="space-y-2">
                    {child.subjects.map((s) => {
                      const active =
                        s.chapters.find((c) => c.isActiveThisWeek) ?? s.chapters[0];
                      return (
                        <li
                          key={s.id}
                          className="flex flex-col items-start gap-0.5 rounded-[12px] border-2 border-[#141413] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm font-bold sm:flex-row sm:items-center sm:justify-between sm:gap-2"
                        >
                          <span className="text-[var(--ink-primary)]">{s.name}</span>
                          <span className="text-xs font-semibold text-[var(--ink-muted)] sm:text-sm sm:font-bold">
                            {active?.title ?? 'Belum ada bab'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </BrutalCard>
              </div>
            )}
          </>
        )}
      </main>

      <nav
        aria-label="Navigasi belajar Junior"
        className="safe-bottom-bar fixed right-0 bottom-0 left-0 z-30 border-t-[2.5px] border-[#141413] bg-[var(--bg-canvas)] pt-2 md:hidden"
      >
        <div className="mx-auto grid max-w-xl grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setTab('misi')}
            aria-current={tab === 'misi' ? 'page' : undefined}
            className={`brutal-nav-btn text-xs ${
              tab === 'misi'
                ? 'bg-[var(--accent-secondary)] text-[#141413]'
                : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
            }`}
          >
            <BookOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">Misi</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('pr')}
            aria-current={tab === 'pr' ? 'page' : undefined}
            className={`brutal-nav-btn text-xs ${
              tab === 'pr'
                ? 'bg-[var(--accent-secondary)] text-[#141413]'
                : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
            }`}
          >
            <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">Tanya PR</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('stiker')}
            aria-current={tab === 'stiker' ? 'page' : undefined}
            className={`brutal-nav-btn text-xs ${
              tab === 'stiker'
                ? 'bg-[var(--accent-secondary)] text-[#141413]'
                : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
            }`}
          >
            <Trophy className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">Stiker</span>
          </button>
        </div>
      </nav>
      <SwitchGuardModal
        open={Boolean(pendingSwitchAction)}
        title={pendingSwitchAction?.title ?? ''}
        description={pendingSwitchAction?.description ?? ''}
        stayLabel={pendingSwitchAction?.stayLabel}
        confirmLabel={pendingSwitchAction?.confirmLabel}
        onStay={() => setPendingSwitchAction(null)}
        onConfirmSwitch={() => {
          const action = pendingSwitchAction;
          setPendingSwitchAction(null);
          action?.run();
        }}
      />
    </ThemeContainer>
  );
}
