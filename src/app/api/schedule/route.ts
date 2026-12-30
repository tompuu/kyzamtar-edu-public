import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  PARENT_COOKIE_NAME,
  requireFamilyApiSession,
  verifyParentSessionToken,
} from '@/lib/auth/session';

const ScheduleUpdateSchema = z.object({
  childSlug: z.enum(['lutfi', 'farid', 'satria']),
  dayOfWeek: z.number().int().min(0).max(6),
  subjectIds: z.array(z.string().min(1)).max(10),
});

export async function POST(request: Request) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;
  await ensureSqliteWal();
  try {
    const body = await request.json();
    const parsed = ScheduleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Format jadwal mapel tidak valid.' },
        { status: 400 }
      );
    }

    if (parsed.data.childSlug !== 'satria') {
      const cookieStore = await cookies();
      if (!verifyParentSessionToken(cookieStore.get(PARENT_COOKIE_NAME)?.value)) {
        return NextResponse.json(
          { error: 'Pengaturan jadwal SD memerlukan PIN orang tua.' },
          { status: 403 }
        );
      }
    }

    const child = await prisma.childProfile.findUnique({
      where: { slug: parsed.data.childSlug },
      include: { subjects: true },
    });
    if (!child) {
      return NextResponse.json(
        { error: 'Profil anak tidak ditemukan.' },
        { status: 404 }
      );
    }

    const allowedSubjectIds = new Set(child.subjects.map((s) => s.id));
    const uniqueSubjectIds = Array.from(new Set(parsed.data.subjectIds));
    for (const sid of uniqueSubjectIds) {
      if (!allowedSubjectIds.has(sid)) {
        return NextResponse.json(
          { error: 'Mata pelajaran tidak sesuai dengan profil anak.' },
          { status: 400 }
        );
      }
    }

    await prisma.$transaction([
      prisma.weeklySchedule.deleteMany({
        where: {
          childId: child.id,
          dayOfWeek: parsed.data.dayOfWeek,
        },
      }),
      ...uniqueSubjectIds.map((subjectId) =>
        prisma.weeklySchedule.create({
          data: {
            childId: child.id,
            dayOfWeek: parsed.data.dayOfWeek,
            subjectId,
          },
        })
      ),
    ]);

    const updated = await prisma.weeklySchedule.findMany({
      where: { childId: child.id },
      include: { subject: true },
      orderBy: [{ dayOfWeek: 'asc' }],
    });

    return NextResponse.json({ ok: true, schedules: updated });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan jadwal mapel.' },
      { status: 500 }
    );
  }
}
