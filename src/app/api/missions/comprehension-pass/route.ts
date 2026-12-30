import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireFamilyApiSession } from '@/lib/auth/session';
import { prisma, ensureSqliteWal } from '@/lib/db';

const PassSchema = z.object({
  childSlug: z.enum(['lutfi', 'farid', 'satria']),
  chapterId: z.string().min(1),
  subChapterId: z.string().optional(),
});

export async function POST(request: Request) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;
  await ensureSqliteWal();

  try {
    const body = await request.json();
    const parsed = PassSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Data observasi tidak lengkap.' },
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

    const chapter = await prisma.chapter.findFirst({
      where: {
        id: parsed.data.chapterId,
        subject: { childId: child.id },
      },
      select: { id: true },
    });
    if (!chapter) {
      return NextResponse.json(
        { error: 'Bab tidak ditemukan untuk profil anak ini.' },
        { status: 404 }
      );
    }

    const subChapterKey = parsed.data.subChapterId?.trim() || 'all';

    const record = await prisma.comprehensionPass.upsert({
      where: {
        childId_chapterId_subChapterKey: {
          childId: child.id,
          chapterId: chapter.id,
          subChapterKey,
        },
      },
      create: {
        childId: child.id,
        chapterId: chapter.id,
        subChapterKey,
      },
      update: {
        passedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true, key: `${record.chapterId}:${record.subChapterKey}` });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan status cek pemahaman.' },
      { status: 500 }
    );
  }
}
