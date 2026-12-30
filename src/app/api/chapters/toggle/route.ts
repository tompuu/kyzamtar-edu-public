import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  PARENT_COOKIE_NAME,
  requireFamilyApiSession,
  verifyParentSessionToken,
} from '@/lib/auth/session';

const ToggleSchema = z.object({
  chapterId: z.string().min(1),
  childSlug: z.enum(['lutfi', 'farid', 'satria']),
});

export async function POST(request: Request) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;
  await ensureSqliteWal();
  try {
    const body = await request.json();
    const parsed = ToggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Parameter bab tidak valid.' },
        { status: 400 }
      );
    }

    if (parsed.data.childSlug !== 'satria') {
      const cookieStore = await cookies();
      if (!verifyParentSessionToken(cookieStore.get(PARENT_COOKIE_NAME)?.value)) {
        return NextResponse.json(
          { error: 'Perubahan bab aktif SD memerlukan PIN orang tua.' },
          { status: 403 }
        );
      }
    }

    const chapter = await prisma.chapter.findUnique({
      where: { id: parsed.data.chapterId },
      include: { subject: { include: { child: true } } },
    });

    if (!chapter || chapter.subject.child.slug !== parsed.data.childSlug) {
      return NextResponse.json(
        { error: 'Bab tidak cocok dengan profil anak.' },
        { status: 404 }
      );
    }

    await prisma.chapter.updateMany({
      where: { subjectId: chapter.subjectId },
      data: { isActiveThisWeek: false },
    });

    const updated = await prisma.chapter.update({
      where: { id: chapter.id },
      data: { isActiveThisWeek: true },
    });

    return NextResponse.json({ ok: true, chapter: updated });
  } catch {
    return NextResponse.json(
      { error: 'Gagal memperbarui bab aktif.' },
      { status: 500 }
    );
  }
}
