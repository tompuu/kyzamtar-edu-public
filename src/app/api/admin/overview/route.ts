import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  PARENT_COOKIE_NAME,
  verifyParentSessionToken,
} from '@/lib/auth/session';
import { getJakartaDateParts } from '@/lib/curriculum/seed-data';

function getDaysAgoIso(days: number): string {
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export async function GET() {
  await ensureSqliteWal();
  const cookieStore = await cookies();
  if (!verifyParentSessionToken(cookieStore.get(PARENT_COOKIE_NAME)?.value)) {
    return NextResponse.json(
      { error: 'PIN orang tua diperlukan.' },
      { status: 403 }
    );
  }

  const { isoDate, dayOfWeek } = getJakartaDateParts();
  const sinceDate = getDaysAgoIso(30);

  const children = await prisma.childProfile.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      subjects: {
        orderBy: { sortOrder: 'asc' },
        include: {
          chapters: {
            orderBy: { orderIndex: 'asc' },
            include: { materials: { orderBy: { createdAt: 'desc' } } },
          },
        },
      },
      schedules: {
        orderBy: { dayOfWeek: 'asc' },
        include: { subject: true },
      },
      missions: {
        where: { missionDate: { gte: sinceDate } },
        orderBy: [{ missionDate: 'desc' }, { updatedAt: 'desc' }],
        include: {
          chapter: { include: { subject: true } },
          questions: { include: { attempts: true } },
        },
      },
      tutorMessages: {
        orderBy: { createdAt: 'desc' },
        take: 8,
      },
    },
  });

  const payload = children.map((child) => {
    const todayMissions = child.missions.filter(
      (m) => m.missionDate === isoDate
    );
    const missionHistory = child.missions.map((m) => ({
      id: m.id,
      missionDate: m.missionDate,
      title: m.title,
      status: m.status,
      sourceMode: m.sourceMode,
      chapterId: m.chapterId,
      chapterTitle: m.chapter.title,
      subjectName: m.chapter.subject.name,
      subChapterTitle: m.subChapterTitle,
      solvedCount: m.questions.filter((q) =>
        q.attempts.some((a) => a.isCorrect)
      ).length,
      totalCount: m.questions.length,
    }));

    return {
      ...child,
      missions: todayMissions,
      missionHistory,
    };
  });

  return NextResponse.json({
    ok: true,
    todayDate: isoDate,
    todayDayOfWeek: dayOfWeek,
    children: payload,
  });
}
