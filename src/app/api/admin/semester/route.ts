import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  PARENT_COOKIE_NAME,
  verifyParentSessionToken,
} from '@/lib/auth/session';

const SemesterSchema = z.object({
  childSlug: z.enum(['lutfi', 'farid', 'satria']),
  activeSemester: z.enum(['1', '2', 'all']),
});

export async function POST(request: Request) {
  await ensureSqliteWal();
  const cookieStore = await cookies();
  if (!verifyParentSessionToken(cookieStore.get(PARENT_COOKIE_NAME)?.value)) {
    return NextResponse.json(
      { error: 'Pengaturan semester memerlukan PIN orang tua.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = SemesterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Parameter semester tidak valid.' },
        { status: 400 }
      );
    }

    const updated = await prisma.childProfile.update({
      where: { slug: parsed.data.childSlug },
      data: { activeSemester: parsed.data.activeSemester },
      select: { slug: true, activeSemester: true },
    });

    return NextResponse.json({ ok: true, child: updated });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan pengaturan semester.' },
      { status: 500 }
    );
  }
}
