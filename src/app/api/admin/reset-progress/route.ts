import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  PARENT_COOKIE_NAME,
  verifyParentSessionToken,
} from '@/lib/auth/session';

const ResetSchema = z.object({
  childSlug: z.enum(['lutfi', 'farid', 'satria']),
  scope: z.enum(['MISSION', 'CHAPTER', 'ALL']),
  missionId: z.string().optional(),
  chapterId: z.string().optional(),
  resetGate: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  await ensureSqliteWal();
  const cookieStore = await cookies();
  if (!verifyParentSessionToken(cookieStore.get(PARENT_COOKIE_NAME)?.value)) {
    return NextResponse.json(
      { error: 'PIN orang tua diperlukan.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = ResetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Permintaan reset tidak valid.' },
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

    const { scope, missionId, chapterId, resetGate } = parsed.data;

    if (scope === 'MISSION') {
      if (!missionId) {
        return NextResponse.json(
          { error: 'ID misi diperlukan untuk reset misi.' },
          { status: 400 }
        );
      }
      const mission = await prisma.dailyMission.findFirst({
        where: { id: missionId, childId: child.id },
        include: { questions: { select: { id: true } } },
      });
      if (!mission) {
        return NextResponse.json(
          { error: 'Misi tidak ditemukan untuk profil anak ini.' },
          { status: 404 }
        );
      }

      const questionIds = mission.questions.map((q) => q.id);
      await prisma.$transaction(async (tx) => {
        if (questionIds.length > 0) {
          await tx.questionAttempt.deleteMany({
            where: { questionId: { in: questionIds } },
          });
        }
        await tx.dailyMission.update({
          where: { id: mission.id },
          data: { status: 'READY' },
        });
        if (resetGate) {
          await tx.comprehensionPass.deleteMany({
            where: { childId: child.id, chapterId: mission.chapterId },
          });
        }
      });

      return NextResponse.json({
        ok: true,
        scope,
        message: 'Progres misi berhasil direset ke awal.',
      });
    }

    if (scope === 'CHAPTER') {
      if (!chapterId) {
        return NextResponse.json(
          { error: 'ID bab diperlukan untuk reset bab.' },
          { status: 400 }
        );
      }
      const missions = await prisma.dailyMission.findMany({
        where: { childId: child.id, chapterId },
        include: { questions: { select: { id: true } } },
      });
      const questionIds = missions.flatMap((m) => m.questions.map((q) => q.id));

      await prisma.$transaction(async (tx) => {
        if (questionIds.length > 0) {
          await tx.questionAttempt.deleteMany({
            where: { questionId: { in: questionIds } },
          });
        }
        if (missions.length > 0) {
          await tx.dailyMission.updateMany({
            where: { id: { in: missions.map((m) => m.id) } },
            data: { status: 'READY' },
          });
        }
        if (resetGate) {
          await tx.comprehensionPass.deleteMany({
            where: { childId: child.id, chapterId },
          });
        }
      });

      return NextResponse.json({
        ok: true,
        scope,
        message: 'Progres bab berhasil direset.',
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.dailyMission.deleteMany({ where: { childId: child.id } });
      await tx.tutorMessage.deleteMany({ where: { childId: child.id } });
      await tx.comprehensionPass.deleteMany({ where: { childId: child.id } });
      await tx.childProfile.update({
        where: { id: child.id },
        data: {
          stars: 0,
          streakDays: 0,
          lastActiveDate: null,
          weakConceptsJson: '[]',
        },
      });
    });

    return NextResponse.json({
      ok: true,
      scope,
      message: `Seluruh progres belajar ${child.name} berhasil direset.`,
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal mereset progres belajar.' },
      { status: 500 }
    );
  }
}
