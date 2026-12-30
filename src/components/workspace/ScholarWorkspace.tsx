'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  LogOut,
  BookOpen,
  MessageSquare,
  Layers,
  BarChart3,
  Sun,
  Moon,
  Send,
  Flame,
  RotateCw,
  ChevronDown,
  ChevronUp,
  Calendar,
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
import { BookPhotoUploader } from '@/components/media/BookPhotoUploader';
import { DAY_NAMES_ID, getStudyTargetDayParts } from '@/lib/curriculum/seed-data';
import type {
  ChildDTO,
  MissionDTO,
  SubChapterModuleDTO,
  SubChapterVideoDTO,
} from '@/lib/types';

type ScholarTab = 'misi' | 'diskusi' | 'flashcard' | 'progres';

export function ScholarWorkspace({
  isPersonalDevice = false,
}: {
  isPersonalDevice?: boolean;
}) {
  const [darkMode, setDarkMode] = useState(false);
  const [tab, setTab] = useState<ScholarTab>('misi');
  const [child, setChild] = useState<ChildDTO | null>(null);
  const [mission, setMission] = useState<MissionDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{
    kind: 'correct' | 'retry';
    text: string;
  } | null>(null);

  const [chatHistory, setChatHistory] = useState<
    Array<{ role: 'user' | 'assistant'; content: string }>
  >([]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);

  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [scheduleMsg, setScheduleMsg] = useState('');
  const [showScheduleEditor, setShowScheduleEditor] = useState(false);
  const [expandedDay, setExpandedDay] = useState<number>(() => {
    const d = new Date().getDay();
    return d === 0 ? 6 : d - 1;
  });
  const [selectedSubId, setSelectedSubId] = useState<string>('');
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [showChapterFallbackVid, setShowChapterFallbackVid] = useState(false);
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
  const prevSolvedRef = useRef<number>(0);

  const gateKey = (chapterId: string, subId?: string) =>
    `kyzamtar_gate:satria:${chapterId}:${subId || 'all'}`;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('kyzamtar_scholar_theme');
      if (saved === 'dark') setDarkMode(true);
    } catch {
      // Ignore storage failures in restricted browsers.
    }
  }, []);

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          'kyzamtar_scholar_theme',
          next ? 'dark' : 'light'
        );
      } catch {
        // Ignore storage failures.
      }
      return next;
    });
  };

  const loadMission = async (
    overrideChapterId?: string,
    overrideTarget?: 'today' | 'tomorrow',
    overrideSubChapterId?: string,
    resumeMissionId?: string
  ) => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ child: 'satria' });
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
        setError(json.error || 'Materi hari ini belum tersedia.');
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
      const solved = json.mission.questions
        .filter((q) => q.attempts.some((a) => a.isCorrect))
        .map((q) => q.id);
      setSolvedIds(solved);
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
      const firstOpen = json.mission.questions.findIndex(
        (q) => !solved.includes(q.id)
      );
      setQuestionIdx(firstOpen >= 0 ? firstOpen : 0);
      setSelectedOption('');
      setFeedback(null);
      setCardIdx(0);
      setFlipped(false);
      setChatHistory([
        {
          role: 'assistant',
          content: `Fokus sesi ini: ${json.mission.chapter.subject.name} (${json.mission.chapter.title}). Kirim argumen atau foto soal LKS bila ingin kita bedah secara Sokratik.`,
        },
      ]);
    } catch {
      setError('Gagal memuat materi. Periksa koneksi jaringan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const total = mission?.questions.length ?? 0;
    const solvedCount = solvedIds.length;
    const justFinishedAll =
      learningStep === 'LATIHAN' &&
      total > 0 &&
      solvedCount === total &&
      prevSolvedRef.current < total;
    prevSolvedRef.current = solvedCount;
    if (justFinishedAll) {
      reflectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [solvedIds.length, mission?.questions.length, learningStep]);

  const requestSwitch = (run: () => void) => {
    const total = mission?.questions.length ?? 0;
    const solvedCount = solvedIds.length;
    const inQuizProgress = total > 0 && solvedCount > 0 && solvedCount < total;
    const inComprehension = learningStep === 'CEK_PEMAHAMAN';
    if (!inQuizProgress && !inComprehension) {
      run();
      return;
    }
    setPendingSwitchAction({
      title: inComprehension
        ? 'Sesi cek pemahaman belum selesai'
        : 'Pindah ke materi lain?',
      description: inComprehension
        ? 'Kamu sedang di tahap cek pemahaman. Progres jawabanmu sebelumnya tetap aman tersimpan. Lanjut pindah?'
        : `Kamu sudah menuntaskan ${solvedCount} dari ${total} soal di bab ini. Semua jawabanmu sudah tersimpan dan bisa dilanjutkan lagi nanti.`,
      run,
    });
  };

  useEffect(() => {
    loadMission();
  }, []);

  const currentQuestion = mission?.questions[questionIdx] ?? null;
  const options: string[] = currentQuestion
    ? JSON.parse(currentQuestion.optionsJson || '[]')
    : [];
  const flashcards: Array<{ front: string; back: string }> = mission
    ? JSON.parse(mission.chapter.flashcardsJson || '[]')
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
  const youtubeVideos = activeSubChapter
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
  const currentVideo = youtubeVideos[activeVideoIdx] ?? youtubeVideos[0] ?? null;
  const weakConcepts: string[] = child
    ? JSON.parse(child.weakConceptsJson || '[]')
    : [];

  const submitAnswer = async (opt: string) => {
    if (!currentQuestion) return;
    setSelectedOption(opt);
    try {
      const res = await fetch('/api/missions/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          selectedAnswer: opt,
        }),
      });
      const json = (await res.json()) as {
        isCorrect: boolean;
        explanation?: string;
        hint?: string;
        streakDays: number;
      };
      if (!res.ok) return;

      if (child) {
        setChild({ ...child, streakDays: json.streakDays });
      }
      if (json.isCorrect) {
        setFeedback({
          kind: 'correct',
          text: json.explanation || 'Analisis tepat.',
        });
        setSolvedIds((prev) =>
          prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
        );
      } else {
        setFeedback({
          kind: 'retry',
          text: json.hint || 'Cek kembali rantai sebab-akibat pada konsep bab.',
        });
      }
    } catch {
      setFeedback({
        kind: 'retry',
        text: 'Jawaban gagal dikirim. Coba ulangi.',
      });
    }
  };

  const sendChat = async (message: string) => {
    const clean = message.trim();
    if (!clean || !mission) return;
    setChatInput('');
    setChatBusy(true);
    setChatHistory((prev) => [...prev, { role: 'user', content: clean }]);
    try {
      const allDone =
        mission.questions.length > 0 &&
        solvedIds.length >= mission.questions.length;
      const res = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          childSlug: 'satria',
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
      setChatHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: json.reply || json.error || 'Gagal mendapatkan balasan mentor.',
        },
      ]);
    } catch {
      setChatHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Koneksi ke mentor AI terputus. Coba kirim ulang sebentar lagi.',
        },
      ]);
    } finally {
      setChatBusy(false);
    }
  };

  const toggleScheduleSubject = async (
    dayOfWeek: number,
    subjectId: string
  ) => {
    if (!child) return;
    const currentIds = child.schedules
      .filter((s) => s.dayOfWeek === dayOfWeek)
      .map((s) => s.subjectId);
    const nextIds = currentIds.includes(subjectId)
      ? currentIds.filter((id) => id !== subjectId)
      : [...currentIds, subjectId];

    setScheduleMsg('Menyimpan...');
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          childSlug: 'satria',
          dayOfWeek,
          subjectIds: nextIds,
        }),
      });
      if (!res.ok) {
        setScheduleMsg('Gagal menyimpan jadwal.');
        return;
      }
      setScheduleMsg(`Jadwal hari ${DAY_NAMES_ID[dayOfWeek]} diperbarui.`);
      loadMission(mission?.chapterId);
    } catch {
      setScheduleMsg('Tidak dapat menghubungi server.');
    }
  };

  const studyTarget = getStudyTargetDayParts(new Date(), scheduleMode);
  const todaySubjectIds = new Set(
    (child?.schedules ?? [])
      .filter((s) => s.dayOfWeek === studyTarget.dayOfWeek)
      .map((s) => s.subjectId)
  );
  const todaySubjects = (child?.subjects ?? []).filter((s) =>
    todaySubjectIds.has(s.id)
  );

  return (
    <ThemeContainer
      theme={darkMode ? 'scholar-dark' : 'scholar-light'}
      className="safe-bottom-content"
    >
      <header className="safe-top-bar sticky top-0 z-20 border-b-2 border-[var(--border-ink)] bg-[var(--bg-card)] pb-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {isPersonalDevice ? (
              <button
                type="button"
                aria-label="Keluar akun perangkat"
                onClick={() =>
                  setPendingSwitchAction({
                    title: 'Keluar dari perangkat ini?',
                    description:
                      'Seluruh progres belajar sudah tersimpan di server. Kamu akan kembali ke halaman login.',
                    stayLabel: 'Batal',
                    confirmLabel: 'Ya, Keluar',
                    run: async () => {
                      await fetch('/api/auth/family', { method: 'DELETE' });
                      window.location.href = '/login';
                    },
                  })
                }
                className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)] px-2.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            ) : (
              <Link
                href="/?switch=1"
                aria-label="Ganti profil belajar"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)] px-2.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Ganti Profil</span>
              </Link>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--ink-muted)]">
                Satria | Kelas 11 SMA IPS
              </p>
              <h1 className="truncate text-base font-bold sm:text-lg">
                {mission ? mission.chapter.subject.name : 'Ruang Studi'}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {child && (
              <span className="inline-flex items-center gap-1 rounded-[6px] border-2 border-[#141413] bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-bold text-[#141413]">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                {child.streakDays} hari
              </span>
            )}
            <BrutalButton
              variant="surface"
              size="icon"
              onClick={toggleTheme}
              aria-label={darkMode ? 'Pindah ke mode terang' : 'Pindah ke mode gelap'}
              title={darkMode ? 'Pindah ke mode terang' : 'Pindah ke mode gelap'}
            >
              {darkMode ? (
                <Sun className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5" aria-hidden="true" />
              )}
            </BrutalButton>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        {loading && (
          <BrutalCard className="p-6">
            <p className="font-bold">Menyiapkan fokus belajar hari ini...</p>
          </BrutalCard>
        )}

        {!loading && error && (
          <BrutalCard className="bg-[var(--state-retry)] p-6 text-[#141413]">
            <p className="font-bold">Gagal memuat ruang belajar</p>
            <p className="mt-1 text-sm">{error}</p>
            <BrutalButton
              variant="surface"
              onClick={() => loadMission()}
              className="mt-4"
            >
              Muat Ulang
            </BrutalButton>
          </BrutalCard>
        )}

        {!loading && !error && mission && child && (
          <>
            {tab === 'misi' && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="space-y-4 lg:col-span-7">
                  {recentIncomplete && recentIncomplete.id !== mission.id && (
                    <ResumeMissionBanner
                      incomplete={recentIncomplete}
                      onResume={(missionId) =>
                        requestSwitch(() => loadMission(undefined, undefined, undefined, missionId))
                      }
                    />
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded-[4px] border border-[#141413] bg-[var(--accent-secondary)] px-2 py-0.5 text-xs font-bold text-[#141413]">
                        {mission.chapter.subject.name}
                      </span>
                      <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                        {mission.chapter.title}
                      </h2>
                    </div>
                    <div className="flex w-full min-w-0 flex-wrap gap-2">
                      <select
                        aria-label="Ganti mata pelajaran latihan"
                        value={mission.chapter.subject.id}
                        onChange={(e) => {
                          const nextSubj = child.subjects.find(
                            (s) => s.id === e.target.value
                          );
                          if (!nextSubj) return;
                          const semPref = child.activeSemester ?? '2';
                          const semPool =
                            semPref === 'all'
                              ? nextSubj.chapters
                              : nextSubj.chapters.filter((c) => String(c.semester) === semPref);
                          const pool = semPool.length > 0 ? semPool : nextSubj.chapters;
                          const nextCh =
                            pool.find((c) => c.isActiveThisWeek) ?? pool[0];
                          if (nextCh) requestSwitch(() => loadMission(nextCh.id));
                        }}
                        className="min-h-[40px] w-full min-w-0 max-w-full cursor-pointer rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-bold sm:w-auto"
                      >
                        {child.subjects.map((subj) => (
                          <option key={subj.id} value={subj.id}>
                            Mapel: {subj.name}
                          </option>
                        ))}
                      </select>
                      {(() => {
                        const currentSubj = child.subjects.find(
                          (s) => s.id === mission.chapter.subject.id
                        );
                        const allChs = currentSubj?.chapters ?? [];
                        const semPref = child.activeSemester ?? '2';
                        const filtered =
                          semPref === 'all'
                            ? allChs
                            : allChs.filter((c) => String(c.semester) === semPref);
                        const chs = filtered.length > 0 ? filtered : allChs;
                        const sem2 = chs.filter((c) => c.semester === 2);
                        const sem1 = chs.filter((c) => c.semester === 1);
                        return (
                          <select
                            aria-label="Pilih bab latihan"
                            value={mission.chapterId}
                            onChange={(e) => {
                              const nextChId = e.target.value;
                              requestSwitch(() => {
                                setSelectedSubId('');
                                loadMission(nextChId);
                              });
                            }}
                            className="min-h-[40px] w-full min-w-0 max-w-full cursor-pointer rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-bold sm:w-auto"
                          >
                            {sem2.length > 0 && (
                              <optgroup label="Semester 2">
                                {sem2.map((ch) => (
                                  <option key={ch.id} value={ch.id}>
                                    [Sem 2] {ch.title}
                                    {ch.isActiveThisWeek ? ' (Aktif)' : ''}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {sem1.length > 0 && (
                              <optgroup label="Semester 1">
                                {sem1.map((ch) => (
                                  <option key={ch.id} value={ch.id}>
                                    [Sem 1] {ch.title}
                                    {ch.isActiveThisWeek ? ' (Aktif)' : ''}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                        );
                      })()}
                      {chapterSubChapters.length > 0 && (
                        <select
                          aria-label="Pilih sub-bab latihan"
                          value={selectedSubId}
                          onChange={(e) => {
                            const nextSub = e.target.value;
                            requestSwitch(() => {
                              setSelectedSubId(nextSub);
                              loadMission(mission.chapterId, undefined, nextSub || undefined);
                            });
                          }}
                          className="min-h-[40px] w-full min-w-0 max-w-full cursor-pointer rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-bold sm:w-auto"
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
                          <option value="all">
                            Semua Sub-bab ({chapterSubChapters.length})
                          </option>
                        </select>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--ink-muted)]">
                        {studyTarget.isTomorrow
                          ? `Persiapan Besok (${studyTarget.dayName}):`
                          : `Jadwal Hari Ini (${studyTarget.dayName}):`}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            requestSwitch(() => {
                              setScheduleMode('today');
                              loadMission(undefined, 'today');
                            })
                          }
                          className={`rounded-[6px] border-2 border-[var(--border-ink)] px-2.5 py-0.5 text-xs font-bold ${
                            !studyTarget.isTomorrow
                              ? 'bg-[var(--accent-primary)] text-[#141413]'
                              : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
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
                          className={`rounded-[6px] border-2 border-[var(--border-ink)] px-2.5 py-0.5 text-xs font-bold ${
                            studyTarget.isTomorrow
                              ? 'bg-[var(--accent-primary)] text-[#141413]'
                              : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
                          }`}
                        >
                          Besok
                        </button>
                      </div>
                    </div>
                    {todaySubjects.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {todaySubjects.map((subj) => {
                          const semPref = child.activeSemester ?? '2';
                          const semPool =
                            semPref === 'all'
                              ? subj.chapters
                              : subj.chapters.filter((c) => String(c.semester) === semPref);
                          const pool = semPool.length > 0 ? semPool : subj.chapters;
                          const ch =
                            pool.find((c) => c.isActiveThisWeek) ?? pool[0];
                          if (!ch) return null;
                          const active = mission.chapter.subject.id === subj.id;
                          return (
                            <button
                              key={subj.id}
                              type="button"
                              onClick={() => loadMission(ch.id)}
                              className={`rounded-[6px] border-2 border-[var(--border-ink)] px-2.5 py-1 text-xs font-bold ${
                                active
                                  ? 'bg-[var(--accent-primary)] text-[#141413]'
                                  : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
                              }`}
                            >
                              {subj.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <BrutalProgress
                    current={solvedIds.length}
                    total={Math.max(mission.questions.length, 1)}
                    label={`Tuntas ${solvedIds.length} dari ${mission.questions.length} soal`}
                    showValue
                  />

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
                          {youtubeVideos.length > 1 && (
                            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Pilih video sub-bab">
                              {youtubeVideos.map((vid, idx) => (
                                <button
                                  key={`${vid.youtubeId}-${idx}`}
                                  type="button"
                                  role="tab"
                                  aria-selected={idx === activeVideoIdx}
                                  onClick={() => setActiveVideoIdx(idx)}
                                  className={`min-h-[32px] cursor-pointer rounded-[6px] border-2 border-[var(--border-ink)] px-2.5 py-1 text-xs font-bold ${
                                    idx === activeVideoIdx
                                      ? 'bg-[var(--accent-primary)] text-[#141413]'
                                      : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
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
                        <BrutalCard flat className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs text-[var(--ink-muted)]">
                          <div className="min-w-0">
                            <strong className="text-[var(--ink-primary)]">
                              {activeSubChapter
                                ? `Sub-bab "${activeSubChapter.title}" di Ruang Murid berupa modul PDF / Interaktif (belum ada video khusus).`
                                : 'Video materi belum dipasang untuk bab ini.'}
                            </strong>{' '}
                            {activeSubChapter
                              ? 'Buka modul resmi di bawah atau putar video bab induk.'
                              : 'Pilih sub-bab yang bertanda video atau tambahkan tautan di Dashboard Orang Tua.'}
                          </div>
                          {activeSubChapter && chapterVideos.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setShowChapterFallbackVid(true)}
                              className="shrink-0 cursor-pointer rounded-[6px] border-2 border-[var(--border-ink)] bg-[var(--accent-media)] px-2.5 py-1 text-xs font-bold text-[#141413]"
                            >
                              Putar Video Bab Induk
                            </button>
                          )}
                        </BrutalCard>
                      )}

                      <RuangMuridResources
                        materials={mission.chapter.materials}
                        subChapterModules={subModules}
                        compact
                      />

                      <BrutalCard flat className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-subtle)] p-4">
                        <div className="min-w-0">
                          <p className="text-sm font-bold">
                            Selesai mempelajari video & modul sub-bab?
                          </p>
                          <p className="text-xs text-[var(--ink-muted)]">
                            Soal latihan 10 nomor akan dibuka setelah observasi pemahaman singkat bersama Mentor AI.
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

                  {learningStep === 'CEK_PEMAHAMAN' && (
                    <ComprehensionGate
                      childSlug="satria"
                      childName="Satria"
                      uiMode="SCHOLAR"
                      chapterId={mission.chapterId}
                      chapterTitle={mission.chapter.title}
                      subChapterId={activeSubChapter?.id}
                      subChapterTitle={activeSubChapter?.title}
                      completedCount={solvedIds.length}
                      totalCount={mission.questions.length}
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
                            childSlug: 'satria',
                            chapterId: mission.chapterId,
                            subChapterId: activeSubChapter?.id,
                          }),
                        }).catch(() => {
                          // Local storage fallback keeps flow unblocked offline.
                        });
                        const totalQ = mission.questions.length;
                        const solvedQ = solvedIds.length;
                        const remainingQ = Math.max(totalQ - solvedQ, 0);
                        const bridgeReply =
                          totalQ > 0 && solvedQ >= totalQ
                            ? `Bagus, Satria! Seluruh ${totalQ} soal analisis bab ${mission.chapter.title} sudah tuntas. Kamu bisa meninjau refleksi, mengevaluasi ulang nomor tertentu, atau mencoba tantangan pengayaan.`
                            : solvedQ > 0
                              ? `Bagus, Satria! Kamu sudah menuntaskan ${solvedQ} dari ${totalQ} soal analisis bab ${mission.chapter.title}. Mari lanjutkan ${remainingQ} soal sisanya.`
                              : `Bagus, Satria! Simpulanmu di sesi cek pemahaman sudah tepat. Sekarang kita masuk ke ${totalQ || 10} soal analisis bab ${mission.chapter.title}. Kalau ada nomor yang ingin didiskusikan, lanjutkan obrolan di sini.`;
                        const recentObs = obsMessages.slice(-3);
                        setChatHistory([
                          ...recentObs,
                          { role: 'assistant', content: bridgeReply },
                        ]);
                        setQuizUnlocked(true);
                        setLearningStep('LATIHAN');
                      }}
                    />
                  )}

                  {learningStep === 'LATIHAN' &&
                    mission.questions.length > 0 &&
                    solvedIds.length === mission.questions.length && (
                      <div ref={reflectionRef}>
                        <ReflectionAndEnrichment
                          childSlug="satria"
                          childName="Satria"
                          uiMode="SCHOLAR"
                          chapterId={mission.chapterId}
                          chapterTitle={mission.chapter.title}
                          subChapterTitle={activeSubChapter?.title}
                          stats={mission.questions.map((q) => ({
                            prompt: q.prompt,
                            conceptTag: q.conceptTag,
                            attemptsCount: Math.max(q.attempts.length, 1),
                            solved: solvedIds.includes(q.id),
                          }))}
                        />
                      </div>
                    )}

                  {learningStep === 'LATIHAN' && quizUnlocked && currentQuestion && (
                    <BrutalCard className="p-5">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[var(--ink-muted)]">
                        <span>
                          SOAL {questionIdx + 1} / {mission.questions.length}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setLearningStep('MATERI')}
                            className="cursor-pointer font-bold underline underline-offset-4 hover:text-[var(--ink-primary)]"
                          >
                            Lihat Materi Lagi
                          </button>
                          <span>Tag: {currentQuestion.conceptTag}</span>
                        </div>
                      </div>

                      <div
                        className="mb-4 flex flex-wrap gap-1.5"
                        role="navigation"
                        aria-label="Navigasi nomor soal"
                      >
                        {mission.questions.map((q, idx) => {
                          const isCurrent = idx === questionIdx;
                          const isSolved = solvedIds.includes(q.id);
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                setQuestionIdx(idx);
                                setSelectedOption('');
                                setFeedback(null);
                              }}
                              aria-label={`Buka soal ${idx + 1}${isSolved ? ' (sudah benar)' : ''}`}
                              aria-current={isCurrent ? 'step' : undefined}
                              className={`min-h-[34px] min-w-[34px] cursor-pointer rounded-[7px] border-2 border-[var(--border-ink)] px-2 text-xs font-bold ${
                                isCurrent
                                  ? 'bg-[var(--accent-primary)] text-[#141413]'
                                  : isSolved
                                    ? 'bg-[var(--state-correct)] text-[#141413]'
                                    : 'bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                              }`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>

                      <p className="mb-4 text-base font-medium leading-relaxed">
                        {currentQuestion.prompt}
                      </p>

                      <div className="space-y-2.5">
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
                              className="w-full justify-start text-left text-sm font-semibold leading-snug"
                            >
                              {opt}
                            </BrutalButton>
                          );
                        })}
                      </div>

                      {feedback && (
                        <div
                          role="status"
                          className={`mt-4 rounded-[7px] border-2 border-[#141413] p-3.5 text-sm font-medium text-[#141413] ${
                            feedback.kind === 'correct'
                              ? 'bg-[var(--state-correct)]'
                              : 'bg-[var(--state-retry)]'
                          }`}
                        >
                          <p>{feedback.text}</p>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--border-ink)]/20 pt-3">
                        <BrutalButton
                          variant="surface"
                          disabled={questionIdx <= 0}
                          onClick={() => {
                            setQuestionIdx((i) => Math.max(0, i - 1));
                            setSelectedOption('');
                            setFeedback(null);
                          }}
                          className="text-xs py-2 px-3"
                        >
                          Soal Sebelumnya
                        </BrutalButton>
                        <BrutalButton
                          variant={feedback?.kind === 'correct' ? 'primary' : 'surface'}
                          disabled={questionIdx + 1 >= mission.questions.length}
                          onClick={() => {
                            setQuestionIdx((i) =>
                              Math.min(mission.questions.length - 1, i + 1)
                            );
                            setSelectedOption('');
                            setFeedback(null);
                          }}
                          className="text-xs py-2 px-3"
                        >
                          {feedback?.kind === 'correct'
                            ? 'Lanjut Soal Berikutnya'
                            : 'Lewati / Soal Berikutnya'}
                        </BrutalButton>
                      </div>
                    </BrutalCard>
                  )}

                  <BrutalCard flat className="p-4">
                    <h3 className="mb-2 text-sm font-bold">Ringkasan Konsep Bab</h3>
                    <div className="space-y-1 text-sm leading-relaxed text-[var(--ink-muted)] whitespace-pre-line">
                      {mission.chapter.coreConceptsMd}
                    </div>
                  </BrutalCard>
                </section>

                <aside className="space-y-4 lg:col-span-5">
                  {learningStep === 'LATIHAN' && (
                  <BrutalCard className="flex flex-col p-4">
                    <div className="mb-3 flex items-center justify-between border-b-2 border-[var(--border-ink)] pb-2">
                      <h2 className="text-sm font-bold">Mentor Sokratik AI</h2>
                      <span className="text-xs font-semibold text-[var(--ink-muted)]">
                        Anti-Joki aktif
                      </span>
                    </div>

                    <div className="mb-3 max-h-80 space-y-2.5 overflow-y-auto pr-1">
                      {chatHistory.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`rounded-[7px] border-2 border-[var(--border-ink)] p-3 text-sm leading-relaxed ${
                            msg.role === 'assistant'
                              ? 'bg-[var(--bg-subtle)]'
                              : 'bg-[var(--accent-secondary)] text-[#141413]'
                          }`}
                        >
                          <span className="mb-1 block text-xs font-bold opacity-80">
                            {msg.role === 'assistant' ? 'Mentor' : 'Satria'}
                          </span>
                          <p className="whitespace-pre-line">{msg.content}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mb-3 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          sendChat('Beri satu pertanyaan pemantik konsep untuk soal ini.')
                        }
                        className="rounded-[6px] border border-[var(--border-ink)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold"
                      >
                        Pemantik konsep
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          sendChat('Kaitkan materi ini dengan contoh nyata di Indonesia.')
                        }
                        className="rounded-[6px] border border-[var(--border-ink)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold"
                      >
                        Contoh nyata Indonesia
                      </button>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendChat(chatInput);
                      }}
                      className="flex gap-2"
                    >
                      <label htmlFor="sr-chat-input" className="sr-only">
                        Tulis argumen atau pertanyaan
                      </label>
                      <input
                        id="sr-chat-input"
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Tulis argumen atau tanya soal..."
                        className="min-w-0 flex-1 rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-card)] px-3 py-2 text-sm"
                      />
                      <BrutalButton
                        type="submit"
                        variant="primary"
                        disabled={chatBusy || !chatInput.trim()}
                        aria-label="Kirim pesan"
                        className="px-3"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                      </BrutalButton>
                    </form>
                  </BrutalCard>
                  )}

                  <BrutalCard flat className="p-4">
                    <h3 className="mb-2 text-sm font-bold">
                      Upload Foto Buku / LKS ke Bab Ini
                    </h3>
                    <BookPhotoUploader
                      childSlug="satria"
                      mode="chapter-material"
                      chapterId={mission.chapterId}
                      buttonLabel="Foto Catatan / LKS"
                      onExtracted={(txt) => {
                        setChatHistory((prev) => [
                          ...prev,
                          {
                            role: 'assistant',
                            content: `Catatan berhasil diekstrak ke bab ini:\n${txt}`,
                          },
                        ]);
                      }}
                    />
                  </BrutalCard>
                </aside>
              </div>
            )}

            {tab === 'diskusi' && (
              <div className="mx-auto max-w-2xl space-y-4">
                <BrutalCard className="p-5">
                  <h2 className="text-xl font-bold">Diskusi & Foto Soal LKS</h2>
                  <p className="mt-1 mb-4 text-sm text-[var(--ink-muted)]">
                    Gunakan untuk membedah soal ulangan atau kasus IPS tanpa mengotori catatan bab permanen.
                  </p>
                  <BookPhotoUploader
                    childSlug="satria"
                    mode="homework-chat"
                    buttonLabel="Foto Soal untuk Dibedah"
                    onExtracted={(txt) =>
                      setChatHistory((prev) => [
                        ...prev,
                        { role: 'assistant', content: txt },
                      ])
                    }
                  />
                </BrutalCard>
                <BrutalCard flat className="space-y-3 p-4">
                  {chatHistory.map((msg, i) => (
                    <div
                      key={i}
                      className="border-b border-[var(--border-ink)] pb-2 last:border-b-0 text-sm whitespace-pre-line"
                    >
                      <strong className="mr-2">
                        {msg.role === 'assistant' ? 'Mentor:' : 'Satria:'}
                      </strong>
                      {msg.content}
                    </div>
                  ))}
                </BrutalCard>
              </div>
            )}

            {tab === 'flashcard' && (
              <div className="mx-auto max-w-xl space-y-4">
                <h2 className="text-xl font-bold">Flashcard: {mission.chapter.title}</h2>
                {flashcards.length === 0 ? (
                  <BrutalCard className="p-6">
                    <p className="text-sm text-[var(--ink-muted)]">
                      Belum ada flashcard untuk bab ini.
                    </p>
                  </BrutalCard>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setFlipped((f) => !f)}
                      className="brutal-card flex min-h-56 w-full flex-col items-center justify-center p-6 text-center"
                    >
                      <span className="mb-2 text-xs font-bold text-[var(--ink-muted)]">
                        {flipped ? 'JAWABAN / KONSEP' : 'ISTILAH / PERTANYAAN'} ({cardIdx + 1}/{flashcards.length})
                      </span>
                      <span className="text-xl font-bold leading-snug">
                        {flipped
                          ? flashcards[cardIdx]?.back
                          : flashcards[cardIdx]?.front}
                      </span>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)]">
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Ketuk untuk membalik kartu
                      </span>
                    </button>
                    <div className="flex justify-between gap-3">
                      <BrutalButton
                        variant="surface"
                        onClick={() => {
                          setFlipped(false);
                          setCardIdx(
                            (i) => (i - 1 + flashcards.length) % flashcards.length
                          );
                        }}
                      >
                        Sebelumnya
                      </BrutalButton>
                      <BrutalButton
                        variant="primary"
                        onClick={() => {
                          setFlipped(false);
                          setCardIdx((i) => (i + 1) % flashcards.length);
                        }}
                      >
                        Berikutnya
                      </BrutalButton>
                    </div>
                  </>
                )}
              </div>
            )}

            {tab === 'progres' && (
              <div className="mx-auto max-w-3xl space-y-4">
                <BrutalCard className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold">Ringkasan Progres Satria</h2>
                      <p className="mt-0.5 text-xs font-semibold text-[var(--ink-muted)]">
                        Fokus saat ini: {mission.chapter.subject.name}
                      </p>
                    </div>
                    <BrutalButton
                      variant="primary"
                      size="sm"
                      onClick={() => setTab('misi')}
                      className="text-xs"
                    >
                      Lanjut Misi
                    </BrutalButton>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    <div className="rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)] p-3 text-center">
                      <p className="text-2xl font-extrabold tabular-nums">
                        {child.streakDays}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
                        Hari Streak
                      </p>
                    </div>
                    <div className="rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)] p-3 text-center">
                      <p className="text-2xl font-extrabold tabular-nums">
                        {solvedIds.length}/{mission.questions.length}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
                        Soal Tuntas
                      </p>
                    </div>
                    <div className="rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)] p-3 text-center">
                      <p className="text-2xl font-extrabold tabular-nums">
                        {weakConcepts.length}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
                        Perlu Ulang
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="mb-1.5 text-xs font-bold text-[var(--ink-muted)]">
                      Progres Bab: {mission.chapter.title}
                    </p>
                    <BrutalProgress
                      current={solvedIds.length}
                      total={Math.max(mission.questions.length, 1)}
                      label={`Progres bab ${solvedIds.length} dari ${mission.questions.length} soal`}
                      showValue
                    />
                  </div>

                  <div className="mt-4 border-t-2 border-[var(--border-ink)]/15 pt-4">
                    <h3 className="mb-2 text-sm font-bold">
                      Topik yang Perlu Diulang
                    </h3>
                    {weakConcepts.length === 0 ? (
                      <p className="text-xs font-semibold text-[var(--ink-muted)]">
                        Mantap, belum ada topik yang tertinggal saat ini.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {weakConcepts.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-[6px] border-2 border-[#141413] bg-[var(--state-retry)] px-2.5 py-1 text-xs font-bold text-[#141413]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </BrutalCard>

                <BrutalCard flat className="p-5">
                  <h2 className="mb-3 text-lg font-bold">
                    Daftar Mapel &amp; Bab Aktif
                  </h2>
                  <ul className="space-y-2">
                    {child.subjects.map((s) => {
                      const active =
                        s.chapters.find((c) => c.isActiveThisWeek) ?? s.chapters[0];
                      return (
                        <li
                          key={s.id}
                          className="flex flex-col items-start gap-0.5 rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm font-bold sm:flex-row sm:items-center sm:justify-between sm:gap-2"
                        >
                          <span className="text-[var(--ink-primary)]">{s.name}</span>
                          <span className="text-xs font-semibold text-[var(--ink-muted)] sm:text-right">
                            {active?.title ?? 'Belum ada bab'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </BrutalCard>

                <BrutalCard flat className="overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={showScheduleEditor}
                    onClick={() => setShowScheduleEditor((v) => !v)}
                    className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 p-4 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Calendar className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold">
                          Atur Jadwal Mapel Mingguan
                        </p>
                        <p className="text-xs text-[var(--ink-muted)]">
                          Opsional · Ketuk untuk mengubah mapel fokus tiap hari
                        </p>
                      </div>
                    </div>
                    {showScheduleEditor ? (
                      <ChevronUp className="h-5 w-5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-5 w-5 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {showScheduleEditor && (
                    <div className="space-y-2 border-t-2 border-[var(--border-ink)]/20 p-4 pt-3">
                      {DAY_NAMES_ID.map((dayName, dayIndex) => {
                        const activeIds = new Set(
                          child.schedules
                            .filter((s) => s.dayOfWeek === dayIndex)
                            .map((s) => s.subjectId)
                        );
                        const activeNames = child.subjects
                          .filter((s) => activeIds.has(s.id))
                          .map((s) => s.name);
                        const isOpen = expandedDay === dayIndex;
                        return (
                          <div
                            key={dayName}
                            className="overflow-hidden rounded-[7px] border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)]"
                          >
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() => setExpandedDay(isOpen ? -1 : dayIndex)}
                              className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left"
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
                              <div className="flex flex-wrap gap-1.5 border-t-2 border-[var(--border-ink)]/15 bg-[var(--bg-card)] p-3">
                                {child.subjects.map((s) => {
                                  const picked = activeIds.has(s.id);
                                  return (
                                    <button
                                      key={s.id}
                                      type="button"
                                      aria-pressed={picked}
                                      onClick={() =>
                                        toggleScheduleSubject(dayIndex, s.id)
                                      }
                                      className={`min-h-[44px] cursor-pointer rounded-[6px] border-2 border-[var(--border-ink)] px-3 py-1.5 text-xs font-bold ${
                                        picked
                                          ? 'bg-[var(--accent-primary)] text-[#141413]'
                                          : 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                                      }`}
                                    >
                                      {picked ? '✓ ' : ''}
                                      {s.name}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {scheduleMsg && (
                        <p
                          className="pt-1 text-xs font-bold text-[var(--ink-muted)]"
                          role="status"
                        >
                          {scheduleMsg}
                        </p>
                      )}
                    </div>
                  )}
                </BrutalCard>
              </div>
            )}
          </>
        )}
      </main>

      <nav
        aria-label="Navigasi belajar Scholar"
        className="safe-bottom-bar fixed right-0 bottom-0 left-0 z-30 border-t-2 border-[var(--border-ink)] bg-[var(--bg-card)] pt-2"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1.5 sm:gap-2">
          {(
            [
              { id: 'misi', label: 'Misi', Icon: BookOpen },
              { id: 'diskusi', label: 'Diskusi', Icon: MessageSquare },
              { id: 'flashcard', label: 'Flashcard', Icon: Layers },
              { id: 'progres', label: 'Progres', Icon: BarChart3 },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`brutal-nav-btn text-[11px] sm:text-xs ${
                tab === id
                  ? 'bg-[var(--accent-primary)] text-[#141413]'
                  : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          ))}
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
