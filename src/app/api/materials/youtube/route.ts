import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  PARENT_COOKIE_NAME,
  verifyParentSessionToken,
} from '@/lib/auth/session';
import { parseSafeYouTubeUrl } from '@/lib/youtube/safe-youtube';

const YoutubeSchema = z.object({
  chapterId: z.string().min(1),
  title: z.string().min(3).max(120),
  url: z.string().min(8),
  summary: z.string().max(1500).optional(),
  allowShorts: z.boolean().optional(),
});

export async function POST(request: Request) {
  await ensureSqliteWal();
  const cookieStore = await cookies();
  if (!verifyParentSessionToken(cookieStore.get(PARENT_COOKIE_NAME)?.value)) {
    return NextResponse.json(
      { error: 'Diperlukan PIN orang tua untuk menambahkan video.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = YoutubeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Judul dan tautan video YouTube wajib diisi.' },
        { status: 400 }
      );
    }

    const safe = parseSafeYouTubeUrl(parsed.data.url, {
      allowShorts: Boolean(parsed.data.allowShorts),
    });
    if (!safe.ok) {
      return NextResponse.json({ error: safe.reason }, { status: 400 });
    }

    const material = await prisma.materialSource.create({
      data: {
        chapterId: parsed.data.chapterId,
        type: 'YOUTUBE',
        title: parsed.data.title.trim(),
        youtubeId: safe.videoId,
        sourceRef: parsed.data.url.trim(),
        extractedText:
          parsed.data.summary?.trim() ||
          `Video pembelajaran terkurasi: ${parsed.data.title.trim()}`,
        allowShorts: Boolean(parsed.data.allowShorts),
      },
    });

    return NextResponse.json({ ok: true, material });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan tautan video.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  await ensureSqliteWal();
  const cookieStore = await cookies();
  if (!verifyParentSessionToken(cookieStore.get(PARENT_COOKIE_NAME)?.value)) {
    return NextResponse.json(
      { error: 'Diperlukan PIN orang tua.' },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID materi wajib ada.' }, { status: 400 });
  }

  await prisma.materialSource.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
