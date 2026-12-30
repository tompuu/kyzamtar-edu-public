import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireFamilyApiSession } from '@/lib/auth/session';
import { prisma, ensureSqliteWal } from '@/lib/db';
import { callNineRouter } from '@/lib/ai/ninerouter';
import { buildTutorSystemPrompt } from '@/lib/ai/personas';
import { sanitizeAntiJokiResponse } from '@/lib/ai/tutor';
import {
  evaluateLocalComprehensionTurn,
  parseReadyMarker,
  type ComprehensionStage,
} from '@/lib/ai/comprehension';
import type { UiMode } from '@/lib/curriculum/seed-data';

const ChatSchema = z.object({
  childSlug: z.enum(['lutfi', 'farid', 'satria']),
  chapterId: z.string().optional(),
  questionId: z.string().optional(),
  context: z.string().default('GENERAL'),
  message: z.string().min(1).max(1500),
  mode: z.enum(['TUTOR', 'COMPREHENSION_CHECK']).default('TUTOR'),
  subChapterTitle: z.string().optional(),
  comprehensionStage: z.enum(['INITIAL', 'CLARIFY', 'VERIFY']).default('INITIAL'),
});

export async function POST(request: Request) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;
  await ensureSqliteWal();
  try {
    const body = await request.json();
    const parsed = ChatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Pesan untuk guru AI tidak valid.' },
        { status: 400 }
      );
    }

    const child = await prisma.childProfile.findUnique({
      where: { slug: parsed.data.childSlug },
    });
    if (!child) {
      return NextResponse.json(
        { error: 'Profil anak tidak ditemukan.' },
        { status: 404 }
      );
    }

    const question = parsed.data.questionId
      ? await prisma.missionQuestion.findUnique({
          where: { id: parsed.data.questionId },
          include: {
            attempts: true,
            mission: { include: { chapter: { include: { subject: true } } } },
          },
        })
      : null;

    if (question && question.mission.childId !== child.id) {
      return NextResponse.json(
        { error: 'Soal tidak cocok dengan profil anak.' },
        { status: 404 }
      );
    }

    const explicitChapter =
      !question && parsed.data.chapterId
        ? await prisma.chapter.findUnique({
            where: { id: parsed.data.chapterId },
            include: { subject: true },
          })
        : null;

    if (explicitChapter && explicitChapter.subject.childId !== child.id) {
      return NextResponse.json(
        { error: 'Bab tidak cocok dengan profil anak.' },
        { status: 404 }
      );
    }

    const chapter = question?.mission.chapter ?? explicitChapter;

    const isSolved = question
      ? question.attempts.some((a) => a.isCorrect)
      : false;

    const weakConcepts: string[] = JSON.parse(child.weakConceptsJson || '[]');
    const uiMode = (child.uiMode === 'SCHOLAR' ? 'SCHOLAR' : 'JUNIOR') as UiMode;
    const isComprehension = parsed.data.mode === 'COMPREHENSION_CHECK';
    const systemPrompt = buildTutorSystemPrompt({
      childName: child.name,
      slug: child.slug,
      gradeLabel: child.gradeLabel,
      uiMode,
      chapterTitle: chapter?.title ?? 'Diskusi Belajar Bebas',
      coreConceptsMd: chapter?.coreConceptsMd ?? 'Bantu siswa memahami konsep dasar.',
      weakConcepts,
      mode: parsed.data.mode,
      subChapterTitle: parsed.data.subChapterTitle,
      comprehensionStage: parsed.data.comprehensionStage,
      activeQuestion: question
        ? {
            prompt: question.prompt,
            correctAnswer: question.correctAnswer,
            hintLevel1: question.hintLevel1,
          }
        : undefined,
      attemptCount: question?.attempts.length ?? 0,
    });

    const history = await prisma.tutorMessage.findMany({
      where: { childId: child.id, context: parsed.data.context },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    await prisma.tutorMessage.create({
      data: {
        childId: child.id,
        context: parsed.data.context,
        role: 'user',
        content: parsed.data.message.trim(),
      },
    });

    let finalReply: string;
    let sourceMode: 'NINEROUTER' | 'FALLBACK' = 'NINEROUTER';
    let readyForQuiz = false;
    let nextStage: ComprehensionStage = parsed.data.comprehensionStage;

    try {
      const rawReply = await callNineRouter({
        modelTier: child.uiMode === 'SCHOLAR' ? 'reasoning' : 'fast',
        messages: [
          { role: 'system', content: systemPrompt },
          ...history
            .reverse()
            .map((m) => ({
              role: (m.role === 'assistant' ? 'assistant' : 'user') as
                | 'user'
                | 'assistant',
              content: m.content,
            })),
          { role: 'user', content: parsed.data.message.trim() },
        ],
        temperature: 0.55,
        timeoutMs: 45_000,
      });

      if (isComprehension) {
        const parsedReady = parseReadyMarker(rawReply);
        finalReply = parsedReady.cleanedReply;
        // Enforce mandatory observation turn: never unlock or instruct to start on INITIAL click.
        if (parsed.data.comprehensionStage === 'INITIAL') {
          readyForQuiz = false;
          nextStage = 'VERIFY';
          if (/mulai\s+10\s+soal/i.test(finalReply)) {
            const guided = evaluateLocalComprehensionTurn({
              childName: child.name,
              uiMode,
              chapterTitle: chapter?.title ?? 'Materi Belajar',
              subChapterTitle: parsed.data.subChapterTitle,
              coreConceptsMd: chapter?.coreConceptsMd ?? '',
              userMessage: parsed.data.message.trim(),
              stage: 'INITIAL',
            });
            finalReply = guided.reply;
            nextStage = guided.nextStage;
          }
        } else {
          readyForQuiz = parsedReady.readyForQuiz;
          nextStage = readyForQuiz ? 'VERIFY' : parsed.data.comprehensionStage;
        }
      } else {
        finalReply = sanitizeAntiJokiResponse(
          rawReply,
          question
            ? {
                correctAnswer: question.correctAnswer,
                hintLevel1: question.hintLevel1,
              }
            : undefined,
          isSolved
        );
      }
    } catch {
      sourceMode = 'FALLBACK';
      if (isComprehension) {
        const localResult = evaluateLocalComprehensionTurn({
          childName: child.name,
          uiMode,
          chapterTitle: chapter?.title ?? 'Materi Belajar',
          subChapterTitle: parsed.data.subChapterTitle,
          coreConceptsMd: chapter?.coreConceptsMd ?? '',
          userMessage: parsed.data.message.trim(),
          stage: parsed.data.comprehensionStage,
        });
        finalReply = localResult.reply;
        readyForQuiz = localResult.readyForQuiz;
        nextStage = localResult.nextStage;
      } else {
        finalReply = question
          ? `Koneksi ke guru AI sedang sibuk. Coba petunjuk ini dulu ya: ${question.hintLevel1}`
          : 'Koneksi ke guru AI sedang sibuk. Silakan coba kirim pertanyaanmu sebentar lagi.';
      }
    }

    await prisma.tutorMessage.create({
      data: {
        childId: child.id,
        context: parsed.data.context,
        role: 'assistant',
        content: finalReply,
      },
    });

    return NextResponse.json({
      reply: finalReply,
      sourceMode,
      ...(isComprehension ? { readyForQuiz, nextStage } : {}),
    });
  } catch {
    return NextResponse.json(
      { error: 'Terjadi kendala saat menghubungi guru AI.' },
      { status: 500 }
    );
  }
}
