import { z } from 'zod';
import { prisma, ensureSqliteWal } from '@/lib/db';
import { callNineRouter } from '@/lib/ai/ninerouter';
import {
  getStudyTargetDayParts,
  type UiMode,
} from '@/lib/curriculum/seed-data';

export interface GeneratedQuestion {
  prompt: string;
  visualHint?: string;
  options: string[];
  correctAnswer: string;
  hintLevel1: string;
  hintLevel2: string;
  explanation: string;
  conceptTag: string;
}

export const MIN_QUESTIONS_PER_MISSION = 10;

const QuestionSchema = z.object({
  prompt: z.string().min(5),
  visualHint: z.string().optional(),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.string().min(1),
  hintLevel1: z.string().min(4),
  hintLevel2: z.string().min(4),
  explanation: z.string().min(5),
  conceptTag: z.string().min(2),
});

const MissionPayloadSchema = z.object({
  title: z.string().min(3),
  questions: z.array(QuestionSchema).min(1).max(15),
});

const POSITIONAL_OPTION_RE =
  /semua\s+(?:jawaban|pilihan|pernyataan|opsi|benar|salah)|tidak\s+ada\s+(?:yang\s+benar|jawaban)|a\s+dan\s+b|b\s+dan\s+c|a\s*,\s*b|pilihan\s+[a-e]\b|di\s+atas\b/i;

function buildBalancedTargets(count: number, optionCount: number): number[] {
  const safeLen = Math.max(optionCount, 1);
  const targets = Array.from({ length: count }, (_, i) => i % safeLen);
  for (let i = targets.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [targets[i], targets[j]] = [targets[j]!, targets[i]!];
  }
  return targets;
}

export function shuffleOptionsSafely(options: string[], seed?: number): string[] {
  if (options.length <= 1) return options;
  if (options.some((opt) => POSITIONAL_OPTION_RE.test(opt))) {
    return options;
  }
  const copy = [...options];
  let state = seed ?? Math.floor(Math.random() * 0x7fffffff);
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function balanceOptionsPosition(
  options: string[],
  correctAnswer: string,
  targetIdx: number
): string[] {
  if (options.length <= 1) return options;
  if (options.some((opt) => POSITIONAL_OPTION_RE.test(opt))) {
    return options;
  }
  const shuffled = shuffleOptionsSafely(options);
  const currentIdx = shuffled.indexOf(correctAnswer);
  if (currentIdx < 0) return shuffled;
  const desired = Math.abs(targetIdx) % shuffled.length;
  if (currentIdx !== desired) {
    [shuffled[currentIdx], shuffled[desired]] = [
      shuffled[desired]!,
      shuffled[currentIdx]!,
    ];
  }
  return shuffled;
}

function truncateWord(text: string, maxLen: number): string {
  const clean = text.replace(/\.$/, '').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  return lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced;
}

const JUNIOR_PROMPT_TEMPLATES = [
  (n: number, chapter: string) =>
    `Latihan ${n} (${chapter}): Pernyataan mana yang benar?`,
  (n: number, chapter: string) =>
    `Latihan ${n} (${chapter}): Manakah kalimat yang sesuai dengan pelajaran?`,
  (n: number, chapter: string) =>
    `Latihan ${n} (${chapter}): Pilih jawaban yang paling tepat tentang materi ini.`,
  (n: number, chapter: string) =>
    `Latihan ${n} (${chapter}): Pernyataan berikut yang cocok dengan isi bab adalah?`,
];

const SCHOLAR_PROMPT_TEMPLATES = [
  (n: number, chapter: string) =>
    `Evaluasi konsep #${n} (${chapter}): manakah pernyataan yang paling akurat?`,
  (n: number, chapter: string) =>
    `Analisis materi #${n} (${chapter}): kesimpulan mana yang sesuai dengan konsep inti?`,
  (n: number, chapter: string) =>
    `Uji pemahaman #${n} (${chapter}): pernyataan manakah yang didukung oleh ringkasan bab?`,
  (n: number, chapter: string) =>
    `Tinjauan konsep #${n} (${chapter}): pilih opsi yang tepat berdasarkan prinsip utama bab.`,
];

export function buildFallbackMissionQuestions(params: {
  uiMode: UiMode;
  chapterTitle: string;
  coreConceptsMd: string;
  count?: number;
  startIndex?: number;
}): GeneratedQuestion[] {
  const bullets = params.coreConceptsMd
    .split('\n')
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter((line) => line.length > 15);

  const safeBullets =
    bullets.length >= 3
      ? bullets
      : [
          `Memahami ide utama pada materi ${params.chapterTitle}.`,
          `Menghubungkan contoh nyata sehari-hari dengan konsep ${params.chapterTitle}.`,
          `Menjelaskan kembali langkah penting dari bab ${params.chapterTitle}.`,
        ];

  const totalCount = Math.max(1, params.count ?? MIN_QUESTIONS_PER_MISSION);
  const offset = params.startIndex ?? 0;
  const isJunior = params.uiMode === 'JUNIOR';
  const templates = isJunior ? JUNIOR_PROMPT_TEMPLATES : SCHOLAR_PROMPT_TEMPLATES;

  const optionLen = 4;
  const targets = buildBalancedTargets(totalCount, optionLen);

  return Array.from({ length: totalCount }, (_, i) => {
    const idx = offset + i;
    const fact = safeBullets[idx % safeBullets.length] ?? safeBullets[0]!;
    const correctAnswer = fact;
    const rawOptions = [
      correctAnswer,
      isJunior
        ? `Pernyataan tentang ${truncateWord(params.chapterTitle, 42)} yang tidak perlu dipelajari.`
        : 'Pernyataan tersebut tidak memerlukan dasar konsep dan menyimpang dari tujuan bab.',
      isJunior
        ? 'Topik ini tidak berkaitan sama sekali dengan pelajaran hari ini.'
        : 'Kesimpulan ini mengabaikan hubungan sebab-akibat yang dibahas pada materi.',
      isJunior
        ? 'Cukup memilih secara acak tanpa memahami isi ringkasan.'
        : 'Konsep inti bab ini tidak berlaku dalam kehidupan nyata maupun studi kasus.',
    ];
    const options = balanceOptionsPosition(
      rawOptions,
      correctAnswer,
      targets[i] ?? 0
    );

    return {
      prompt: templates[idx % templates.length]!(idx + 1, params.chapterTitle),
      visualHint: isJunior
        ? /^bab\b|^chapter\b|^unit\b|^b\.\s*(?:indonesia|inggris)/i.test(
            params.chapterTitle
          )
          ? params.chapterTitle
          : `Bab: ${params.chapterTitle}`
        : undefined,
      options,
      correctAnswer,
      hintLevel1: isJunior
        ? 'Baca ulang ringkasan bab dengan tenang, lalu pilih kalimat yang paling cocok.'
        : 'Uji setiap opsi terhadap definisi utama pada ringkasan konsep bab.',
      hintLevel2: `Perhatikan kata kunci penting pada kalimat yang membahas ${params.chapterTitle}.`,
      explanation: `Konsep inti yang tepat adalah: ${fact}`,
      conceptTag: params.chapterTitle,
    };
  });
}

function extractJsonObject(raw: string): string {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start >= 0 && end > start) {
    return raw.slice(start, end + 1);
  }
  return raw;
}

export async function generateMissionQuestionsWithAI(params: {
  childName: string;
  gradeLabel: string;
  uiMode: UiMode;
  subjectName: string;
  chapterTitle: string;
  coreConceptsMd: string;
  extraMaterialsText: string;
  weakConcepts: string[];
  questionCount?: number;
  excludePrompts?: string[];
  startIndex?: number;
}): Promise<{ title: string; questions: GeneratedQuestion[]; sourceMode: 'NINEROUTER' | 'LOCAL_FALLBACK' }> {
  const questionCount = Math.max(1, params.questionCount ?? MIN_QUESTIONS_PER_MISSION);
  const startIndex = params.startIndex ?? 0;
  const prompt = [
    `Buat ${questionCount} soal latihan harian dalam Bahasa Indonesia untuk ${params.childName} (${params.gradeLabel}).`,
    `Mata pelajaran: ${params.subjectName}. Bab: ${params.chapterTitle}.`,
    `Gaya soal: ${
      params.uiMode === 'JUNIOR'
        ? 'Kalimat pendek ramah anak SD, konkret, mudah dibacakan suara.'
        : 'Soal penalaran HOTS dan studi kasus kausalitas setara Kurikulum Merdeka SMA / SNBT.'
    }`,
    params.weakConcepts.length > 0
      ? `Berikan porsi ekstra untuk konsep yang perlu dilatih: ${params.weakConcepts.join(', ')}.`
      : '',
    params.excludePrompts && params.excludePrompts.length > 0
      ? `Jangan mengulang atau menyerupai soal berikut:\n${params.excludePrompts
          .slice(0, 12)
          .map((p, i) => `${i + 1}. ${p}`)
          .join('\n')}`
      : '',
    `Konsep inti:\n${params.coreConceptsMd}`,
    params.extraMaterialsText
      ? `Catatan tambahan dari video/foto buku:\n${params.extraMaterialsText.slice(0, 2000)}`
      : '',
    'Kembalikan HANYA JSON valid dengan format:',
    '{"title":"Judul singkat misi","questions":[{"prompt":"...","visualHint":"opsional","options":["A","B","C","D"],"correctAnswer":"harus persis sama dengan salah satu options","hintLevel1":"petunjuk tanpa bocor jawaban","hintLevel2":"contoh serupa","explanation":"pembahasan jelas","conceptTag":"tag singkat"}]}',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const raw = await callNineRouter({
      modelTier: params.uiMode === 'SCHOLAR' ? 'reasoning' : 'fast',
      messages: [
        {
          role: 'system',
          content: 'Kamu pembuat soal pendidikan Kurikulum Merdeka. Balas hanya dengan JSON valid tanpa markdown fence.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
      timeoutMs: questionCount > 6 ? 32_000 : 22_000,
    });
    const parsedJson = JSON.parse(extractJsonObject(raw));
    const validated = MissionPayloadSchema.parse(parsedJson);
    const aiTargets = buildBalancedTargets(
      validated.questions.length,
      validated.questions[0]?.options.length ?? 4
    );
    const validQuestions = validated.questions.map((q, idx) => {
      const correctAnswer = q.options.includes(q.correctAnswer)
        ? q.correctAnswer
        : q.options[0]!;
      return {
        ...q,
        options: balanceOptionsPosition(
          q.options,
          correctAnswer,
          (aiTargets[idx] ?? idx) % q.options.length
        ),
        correctAnswer,
      };
    });

    if (validQuestions.length < questionCount) {
      const shortfall = questionCount - validQuestions.length;
      const extras = buildFallbackMissionQuestions({
        uiMode: params.uiMode,
        chapterTitle: params.chapterTitle,
        coreConceptsMd: params.coreConceptsMd,
        count: shortfall,
        startIndex: startIndex + validQuestions.length,
      });
      validQuestions.push(...extras);
    }

    return {
      title: validated.title,
      questions: validQuestions,
      sourceMode: 'NINEROUTER',
    };
  } catch {
    return {
      title: `Misi ${params.subjectName}: ${params.chapterTitle}`,
      questions: buildFallbackMissionQuestions({
        uiMode: params.uiMode,
        chapterTitle: params.chapterTitle,
        coreConceptsMd: params.coreConceptsMd,
        count: questionCount,
        startIndex,
      }),
      sourceMode: 'LOCAL_FALLBACK',
    };
  }
}

export type SemesterFilter = '1' | '2' | 'all';

export async function getOrGenerateTodayMission(
  childSlug: string,
  options: {
    overrideChapterId?: string;
    subChapterId?: string;
    forceRegenerate?: boolean;
    scheduleTarget?: 'today' | 'tomorrow';
    semester?: SemesterFilter;
  } = {}
) {
  await ensureSqliteWal();
  const { isoDate, dayOfWeek } = getStudyTargetDayParts(
    new Date(),
    options.scheduleTarget
  );

  const child = await prisma.childProfile.findUnique({
    where: { slug: childSlug },
    include: {
      schedules: {
        include: {
          subject: {
            include: {
              chapters: {
                include: {
                  materials: true,
                  subChapters: { orderBy: { orderIndex: 'asc' } },
                },
              },
            },
          },
        },
      },
      subjects: {
        where: { isEnabled: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          chapters: {
            orderBy: { orderIndex: 'asc' },
            include: {
              materials: true,
              subChapters: { orderBy: { orderIndex: 'asc' } },
            },
          },
        },
      },
    },
  });

  if (!child) {
    return null;
  }

  let targetChapter = null as (typeof child.subjects)[number]['chapters'][number] | null;
  let targetSubjectName = '';
  let targetSubjectCode = '';

  if (options.overrideChapterId) {
    for (const subj of child.subjects) {
      const found = subj.chapters.find((c) => c.id === options.overrideChapterId);
      if (found) {
        targetChapter = found;
        targetSubjectName = subj.name;
        targetSubjectCode = subj.code;
        break;
      }
    }
  }

  const preferredSem =
    options.semester ??
    (child.activeSemester === '1' || child.activeSemester === '2' || child.activeSemester === 'all'
      ? child.activeSemester
      : '2');
  const pickPreferredChapter = (
    chapters: (typeof child.subjects)[number]['chapters']
  ) => {
    const semPool =
      preferredSem === 'all'
        ? chapters
        : chapters.filter((c) => String(c.semester) === preferredSem);
    const pool = semPool.length > 0 ? semPool : chapters;
    return pool.find((c) => c.isActiveThisWeek) ?? pool[0];
  };

  if (!targetChapter) {
    const todaySchedule = child.schedules.find((s) => s.dayOfWeek === dayOfWeek);
    if (todaySchedule) {
      const active = pickPreferredChapter(todaySchedule.subject.chapters);
      if (active) {
        targetChapter = active;
        targetSubjectName = todaySchedule.subject.name;
        targetSubjectCode = todaySchedule.subject.code;
      }
    }
  }

  if (!targetChapter) {
    for (const subj of child.subjects) {
      const active = pickPreferredChapter(subj.chapters);
      if (active) {
        targetChapter = active;
        targetSubjectName = subj.name;
        targetSubjectCode = subj.code;
        break;
      }
    }
  }

  if (!targetChapter) {
    return null;
  }

  const activeSubChapter =
    options.subChapterId === 'all'
      ? null
      : options.subChapterId
        ? targetChapter.subChapters.find((sc) => sc.id === options.subChapterId) ??
          targetChapter.subChapters[0] ??
          null
        : targetChapter.subChapters[0] ?? null;

  let shouldReplaceExisting = Boolean(options.forceRegenerate);
  if (!options.forceRegenerate) {
    const existing = await prisma.dailyMission.findUnique({
      where: {
        childId_chapterId_missionDate: {
          childId: child.id,
          chapterId: targetChapter.id,
          missionDate: isoDate,
        },
      },
      include: {
        chapter: {
          include: {
            subject: true,
            materials: true,
            subChapters: { orderBy: { orderIndex: 'asc' } },
          },
        },
        questions: {
          orderBy: { orderIndex: 'asc' },
          include: { attempts: { orderBy: { createdAt: 'desc' } } },
        },
      },
    });
    if (existing) {
      const hasAttempts = existing.questions.some((q) => q.attempts.length > 0);
      const desiredSubTitle = activeSubChapter?.title ?? null;
      const subChanged =
        (existing.subChapterTitle ?? null) !== desiredSubTitle;
      if (
        existing.questions.length >= MIN_QUESTIONS_PER_MISSION &&
        (!subChanged || hasAttempts)
      ) {
        return existing;
      }
      if (hasAttempts && existing.questions.length >= MIN_QUESTIONS_PER_MISSION) {
        return existing;
      }
      shouldReplaceExisting = true;
    }
  }

  const weakConcepts: string[] = JSON.parse(child.weakConceptsJson || '[]');
  const desiredCount = MIN_QUESTIONS_PER_MISSION;
  const extraMaterialsText = targetChapter.materials
    .filter((m) => m.type !== 'KEMENDIKBUD')
    .map((m) => `${m.title}: ${m.extractedText}`)
    .join('\n\n');

  // Prefer verified real questions from QuestionBank before calling 9Router.
  const storedSem = child.activeSemester;
  const semesterFilter: SemesterFilter =
    options.semester ??
    (storedSem === '1' || storedSem === '2' || storedSem === 'all'
      ? storedSem
      : '2');
  const bankWhere =
    semesterFilter === 'all'
      ? { childSlug: child.slug, subjectCode: targetSubjectCode }
      : {
          childSlug: child.slug,
          subjectCode: targetSubjectCode,
          semester: Number(semesterFilter),
        };
  const semesterLabel =
    semesterFilter === '1'
      ? 'Semester 1'
      : semesterFilter === '2'
        ? 'Semester 2'
        : 'Semua Semester';
  const conceptSuffix =
    semesterFilter === '1'
      ? 'Sem 1'
      : semesterFilter === '2'
        ? 'Sem 2'
        : 'Lintas Sem';

  const chapterSubTitles = targetChapter.subChapters.map((s) => s.title);

  // 1) Exact sub-bab match first (so choosing any sub-bab serves 10/10 exact questions!).
  let exactSubPool: Awaited<ReturnType<typeof prisma.questionBank.findMany>> = [];
  if (activeSubChapter) {
    exactSubPool = await prisma.questionBank.findMany({
      where: {
        childSlug: child.slug,
        subjectCode: targetSubjectCode,
        chapterTag: activeSubChapter.title,
      },
      orderBy: [{ usedCount: 'asc' }, { createdAt: 'asc' }],
      take: 30,
    });
  }

  // 2) Exact chapter sub-bab pool when "Semua Sub-bab Bab Ini" or exact sub-bab has < desiredCount.
  let chapterSubPool: Awaited<ReturnType<typeof prisma.questionBank.findMany>> = [];
  if (exactSubPool.length < desiredCount && chapterSubTitles.length > 0) {
    chapterSubPool = await prisma.questionBank.findMany({
      where: {
        childSlug: child.slug,
        subjectCode: targetSubjectCode,
        chapterTag: { in: chapterSubTitles },
      },
      orderBy: [{ usedCount: 'asc' }, { createdAt: 'asc' }],
      take: 80,
    });
  }

  const exactIds = new Set(exactSubPool.map((q) => q.id));
  const chapterSubIds = new Set(chapterSubPool.map((q) => q.id));

  let fallbackPool: Awaited<ReturnType<typeof prisma.questionBank.findMany>> = [];
  if (exactSubPool.length + chapterSubPool.filter((q) => !exactIds.has(q.id)).length < desiredCount) {
    fallbackPool = await prisma.questionBank.findMany({
      where: bankWhere,
      orderBy: [{ usedCount: 'asc' }, { createdAt: 'asc' }],
      take: 80,
    });
  }

  const stopWords = new Set(['yang', 'pada', 'dalam', 'untuk', 'dengan', 'atau', 'dari', 'serta', 'tentang']);
  const subTokens = activeSubChapter
    ? activeSubChapter.title
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 4 && !stopWords.has(w))
    : [];
  const chapterTokens = targetChapter.title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w));

  const scoreQuestion = (row: (typeof exactSubPool)[number]) => {
    if (exactIds.has(row.id)) return 1000;
    if (chapterSubIds.has(row.id)) return 500;
    const hay = `${row.chapterTag ?? ''} ${row.prompt}`.toLowerCase();
    let score = 0;
    for (const tok of subTokens) {
      if (hay.includes(tok)) score += 4;
    }
    for (const tok of chapterTokens) {
      if (hay.includes(tok)) score += row.chapterTag?.toLowerCase().includes(tok) ? 3 : 1;
    }
    return score;
  };

  const mergedMap = new Map<string, (typeof exactSubPool)[number]>();
  for (const row of [...exactSubPool, ...chapterSubPool, ...fallbackPool]) {
    if (!mergedMap.has(row.id)) mergedMap.set(row.id, row);
  }

  const rankedPool = Array.from(mergedMap.values()).sort((a, b) => {
    const diff = scoreQuestion(b) - scoreQuestion(a);
    if (diff !== 0) return diff;
    return a.usedCount - b.usedCount;
  });

  const bankItems = rankedPool.slice(0, desiredCount);

  let generated: {
    title: string;
    questions: GeneratedQuestion[];
    sourceMode: string;
  };

  if (bankItems.length > 0) {
    const bankOptionCount = Math.max(
      (JSON.parse(bankItems[0]?.optionsJson || '[]') as string[]).length,
      3
    );
    const bankTargets = buildBalancedTargets(bankItems.length, bankOptionCount);
    const bankQuestions: GeneratedQuestion[] = bankItems.map((item, idx) => {
      const parsedOptions = JSON.parse(item.optionsJson || '[]') as string[];
      return {
        prompt: item.prompt,
        visualHint:
          child.uiMode === 'JUNIOR'
            ? activeSubChapter
              ? `Sub-bab: ${activeSubChapter.title}`
              : /^bab\b|^chapter\b|^unit\b|^b\.\s*(?:indonesia|inggris)/i.test(
                    targetChapter.title
                  )
                ? targetChapter.title
                : `Bab: ${targetChapter.title}`
            : undefined,
        options: balanceOptionsPosition(
          parsedOptions,
          item.correctAnswer,
          (bankTargets[idx] ?? idx) % Math.max(parsedOptions.length, 1)
        ),
        correctAnswer: item.correctAnswer,
        hintLevel1: item.hintLevel1,
        hintLevel2: item.hintLevel2,
        explanation: item.explanation,
        conceptTag: activeSubChapter
          ? activeSubChapter.title
          : `${targetSubjectName} ${conceptSuffix}`,
      };
    });

    await prisma.questionBank.updateMany({
      where: { id: { in: bankItems.map((b) => b.id) } },
      data: { usedCount: { increment: 1 } },
    });

    if (bankQuestions.length >= desiredCount) {
      generated = {
        title: `Bank Soal ${targetSubjectName} (${semesterLabel})`,
        sourceMode: 'QUESTION_BANK',
        questions: bankQuestions,
      };
    } else {
      const shortfall = desiredCount - bankQuestions.length;
      const supplement = await generateMissionQuestionsWithAI({
        childName: child.name,
        gradeLabel: child.gradeLabel,
        uiMode: child.uiMode === 'SCHOLAR' ? 'SCHOLAR' : 'JUNIOR',
        subjectName: targetSubjectName,
        chapterTitle: targetChapter.title,
        coreConceptsMd: targetChapter.coreConceptsMd,
        extraMaterialsText,
        weakConcepts,
        questionCount: shortfall,
        excludePrompts: bankQuestions.map((q) => q.prompt),
        startIndex: bankQuestions.length,
      });

      generated = {
        title: `Bank Soal ${targetSubjectName} (${semesterLabel})`,
        sourceMode:
          supplement.sourceMode === 'NINEROUTER'
            ? 'QUESTION_BANK_MIXED'
            : 'QUESTION_BANK_FALLBACK',
        questions: [...bankQuestions, ...supplement.questions.slice(0, shortfall)],
      };
    }
  } else {
    generated = await generateMissionQuestionsWithAI({
      childName: child.name,
      gradeLabel: child.gradeLabel,
      uiMode: child.uiMode === 'SCHOLAR' ? 'SCHOLAR' : 'JUNIOR',
      subjectName: targetSubjectName,
      chapterTitle: targetChapter.title,
      coreConceptsMd: targetChapter.coreConceptsMd,
      extraMaterialsText,
      weakConcepts,
      questionCount: desiredCount,
    });
  }

  if (shouldReplaceExisting) {
    await prisma.dailyMission.deleteMany({
      where: {
        childId: child.id,
        chapterId: targetChapter.id,
        missionDate: isoDate,
      },
    });
  }

  const created = await prisma.dailyMission.create({
    data: {
      childId: child.id,
      chapterId: targetChapter.id,
      missionDate: isoDate,
      title: generated.title,
      status: 'READY',
      sourceMode: generated.sourceMode,
      estimatedMins: child.uiMode === 'JUNIOR' ? 20 : 25,
      subChapterTitle: activeSubChapter?.title ?? null,
      questions: {
        create: generated.questions.map((q, index) => ({
          orderIndex: index + 1,
          prompt: q.prompt,
          visualHint: q.visualHint ?? null,
          optionsJson: JSON.stringify(q.options),
          correctAnswer: q.correctAnswer,
          hintLevel1: q.hintLevel1,
          hintLevel2: q.hintLevel2,
          explanation: q.explanation,
          conceptTag: q.conceptTag,
        })),
      },
    },
    include: {
      chapter: {
        include: {
          subject: true,
          materials: true,
          subChapters: { orderBy: { orderIndex: 'asc' } },
        },
      },
      questions: {
        orderBy: { orderIndex: 'asc' },
        include: { attempts: { orderBy: { createdAt: 'desc' } } },
      },
    },
  });

  return created;
}
