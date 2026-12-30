import { NextRequest, NextResponse } from 'next/server';
import { requireFamilyApiSession } from '@/lib/auth/session';
import {
  getOrGenerateTodayMission,
  type SemesterFilter,
} from '@/lib/ai/mission-generator';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  getJakartaDateParts,
  getStudyTargetDayParts,
} from '@/lib/curriculum/seed-data';

export async function GET(request: NextRequest) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;
  await ensureSqliteWal();
  const childSlug = request.nextUrl.searchParams.get('child') ?? '';
  const overrideChapterId =
    request.nextUrl.searchParams.get('chapterId') || undefined;
  const subChapterId =
    request.nextUrl.searchParams.get('subChapterId') || undefined;
  const resumeMissionId =
    request.nextUrl.searchParams.get('resumeMissionId') || undefined;
  const forceRegenerate =
    request.nextUrl.searchParams.get('regenerate') === '1';
  const targetParam = request.nextUrl.searchParams.get('target');
  const scheduleTarget =
    targetParam === 'today' || targetParam === 'tomorrow'
      ? targetParam
      : undefined;
  const semesterParam = request.nextUrl.searchParams.get('semester');
  const semester: SemesterFilter | undefined =
    semesterParam === '1' || semesterParam === '2' || semesterParam === 'all'
      ? semesterParam
      : undefined;

  if (!['lutfi', 'farid', 'satria'].includes(childSlug)) {
    return NextResponse.json(
      { error: 'Profil anak tidak ditemukan.' },
      { status: 400 }
    );
  }

  const child = await prisma.childProfile.findUnique({
    where: { slug: childSlug },
    include: {
      subjects: {
        where: { isEnabled: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          chapters: {
            orderBy: [{ semester: 'asc' }, { orderIndex: 'asc' }],
            include: { subChapters: { orderBy: { orderIndex: 'asc' } } },
          },
        },
      },
      schedules: { include: { subject: true }, orderBy: { dayOfWeek: 'asc' } },
      comprehensionPasses: {
        select: { chapterId: true, subChapterKey: true },
      },
    },
  });

  if (!child) {
    return NextResponse.json(
      { error: 'Profil anak tidak ditemukan.' },
      { status: 404 }
    );
  }

  let mission = null;
  if (resumeMissionId) {
    mission = await prisma.dailyMission.findFirst({
      where: {
        id: resumeMissionId,
        childId: child.id,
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
  }

  if (!mission) {
    mission = await getOrGenerateTodayMission(childSlug, {
      overrideChapterId,
      subChapterId,
      forceRegenerate,
      scheduleTarget,
      semester,
    });
  }

  if (!mission) {
    return NextResponse.json(
      { error: 'Belum ada bab aktif untuk profil ini.' },
      { status: 404 }
    );
  }

  const { isoDate: todayIsoDate } = getJakartaDateParts();
  const incompleteMission = await prisma.dailyMission.findFirst({
    where: {
      childId: child.id,
      status: 'IN_PROGRESS',
      missionDate: { lt: todayIsoDate },
    },
    orderBy: [{ missionDate: 'desc' }, { updatedAt: 'desc' }],
    include: {
      chapter: {
        include: { subject: true },
      },
      questions: {
        include: { attempts: { select: { isCorrect: true } } },
      },
    },
  });

  const recentIncomplete = incompleteMission
    ? {
        id: incompleteMission.id,
        missionDate: incompleteMission.missionDate,
        chapterId: incompleteMission.chapterId,
        chapterTitle: incompleteMission.chapter.title,
        subjectName: incompleteMission.chapter.subject.name,
        subChapterTitle: incompleteMission.subChapterTitle,
        solvedCount: incompleteMission.questions.filter((q) =>
          q.attempts.some((a) => a.isCorrect)
        ).length,
        totalCount: incompleteMission.questions.length,
      }
    : null;

  const comprehensionPassedKeys = child.comprehensionPasses.map(
    (p) => `${p.chapterId}:${p.subChapterKey}`
  );

  const scheduleMeta = getStudyTargetDayParts(new Date(), scheduleTarget);

  return NextResponse.json({
    mission,
    child,
    scheduleMeta,
    recentIncomplete,
    comprehensionPassedKeys,
  });
}
