import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  PARENT_COOKIE_NAME,
  requireFamilyApiSession,
  verifyParentSessionToken,
} from '@/lib/auth/session';
import { resolveTtsSelection } from '@/lib/tts/voices';

const UpdateSchema = z.object({
  voice: z.string().min(1).max(64).optional(),
  style: z.string().min(1).max(32).optional(),
});

export async function GET() {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;
  await ensureSqliteWal();

  const rows = await prisma.appSetting.findMany({
    where: { key: { in: ['tts_voice', 'tts_style'] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const resolved = resolveTtsSelection(map.get('tts_voice'), map.get('tts_style'));

  return NextResponse.json({
    ok: true,
    voice: resolved.voice,
    style: resolved.style,
  });
}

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
    const parsed = UpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Pengaturan suara tidak valid.' },
        { status: 400 }
      );
    }

    const existingRows = await prisma.appSetting.findMany({
      where: { key: { in: ['tts_voice', 'tts_style'] } },
    });
    const map = new Map(existingRows.map((r) => [r.key, r.value]));
    const resolved = resolveTtsSelection(
      parsed.data.voice ?? map.get('tts_voice'),
      parsed.data.style ?? map.get('tts_style')
    );

    await prisma.$transaction([
      prisma.appSetting.upsert({
        where: { key: 'tts_voice' },
        create: { key: 'tts_voice', value: resolved.voice },
        update: { value: resolved.voice },
      }),
      prisma.appSetting.upsert({
        where: { key: 'tts_style' },
        create: { key: 'tts_style', value: resolved.style },
        update: { value: resolved.style },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      voice: resolved.voice,
      style: resolved.style,
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan pengaturan suara.' },
      { status: 500 }
    );
  }
}
