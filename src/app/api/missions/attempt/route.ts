import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireFamilyApiSession } from '@/lib/auth/session';
import { prisma, ensureSqliteWal } from '@/lib/db';
import { getJakartaDateParts } from '@/lib/curriculum/seed-data';

const AttemptSchema = z.object({
  questionId: z.string().min(1),
  selectedAnswer: z.string().min(1),
});

export async function POST(request: Request) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;
  await ensureSqliteWal();
  try {
    const body = await request.json();
    const parsed = AttemptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Data jawaban tidak lengkap.' },
        { status: 400 }
      );
    }

    const question = await prisma.missionQuestion.findUnique({
      where: { id: parsed.data.questionId },
      include: {
        attempts: true,
        mission: {
          include: {
            child: true,
            questions: { include: { attempts: true } },
          },
        },
      },
    });

    if (!question) {
      return NextResponse.json(
        { error: 'Soal tidak ditemukan.' },
        { status: 404 }
      );
    }

    const isCorrect =
      parsed.data.selectedAnswer.trim() === question.correctAnswer.trim();

    await prisma.questionAttempt.create({
      data: {
        questionId: question.id,
        selectedAnswer: parsed.data.selectedAnswer.trim(),
        isCorrect,
      },
    });

    const child = question.mission.child;
    const weakSet = new Set<string>(JSON.parse(child.weakConceptsJson || '[]'));
    if (!isCorrect) {
      weakSet.add(question.conceptTag);
    } else {
      weakSet.delete(question.conceptTag);
    }

    const previouslySolved = question.attempts.some((a) => a.isCorrect);
    const starsIncrement = isCorrect && !previouslySolved ? 1 : 0;

    const allQuestions = await prisma.missionQuestion.findMany({
      where: { missionId: question.missionId },
      include: { attempts: true },
    });
    const allSolved = allQuestions.every((q) =>
      q.attempts.some((a) => a.isCorrect)
    );

    const { isoDate } = getJakartaDateParts();
    let nextStreak = child.streakDays;
    if (allSolved && child.lastActiveDate !== isoDate) {
      nextStreak += 1;
    }

    const updatedChild = await prisma.childProfile.update({
      where: { id: child.id },
      data: {
        stars: { increment: starsIncrement },
        streakDays: nextStreak,
        lastActiveDate: allSolved ? isoDate : child.lastActiveDate,
        weakConceptsJson: JSON.stringify(Array.from(weakSet).slice(0, 10)),
      },
    });

    await prisma.dailyMission.update({
      where: { id: question.missionId },
      data: { status: allSolved ? 'COMPLETED' : 'IN_PROGRESS' },
    });

    const previousWrongCount = question.attempts.filter((a) => !a.isCorrect).length;
    const hintMessage =
      previousWrongCount >= 1 ? question.hintLevel2 : question.hintLevel1;

    return NextResponse.json({
      isCorrect,
      explanation: isCorrect ? question.explanation : undefined,
      hint: isCorrect ? undefined : hintMessage,
      stars: updatedChild.stars,
      streakDays: updatedChild.streakDays,
      missionCompleted: allSolved,
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan jawaban.' },
      { status: 500 }
    );
  }
}
