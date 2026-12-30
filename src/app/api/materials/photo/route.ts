import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  PARENT_COOKIE_NAME,
  requireFamilyApiSession,
  verifyParentSessionToken,
} from '@/lib/auth/session';
import { extractLessonFromImageDataUrl } from '@/lib/ai/vision-extractor';

const PhotoSchema = z.object({
  childSlug: z.enum(['lutfi', 'farid', 'satria']),
  mode: z.enum(['homework-chat', 'chapter-material']),
  chapterId: z.string().optional(),
  title: z.string().max(120).optional(),
  imageDataUrl: z.string().min(30),
});

export async function POST(request: Request) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;
  await ensureSqliteWal();
  try {
    const body = await request.json();
    const parsed = PhotoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Data foto tidak lengkap.' },
        { status: 400 }
      );
    }

    // Only Satria (SMA) or unlocked Parent can permanently append chapter material.
    if (
      parsed.data.mode === 'chapter-material' &&
      parsed.data.childSlug !== 'satria'
    ) {
      const cookieStore = await cookies();
      const parentToken = cookieStore.get(PARENT_COOKIE_NAME)?.value;
      if (!verifyParentSessionToken(parentToken)) {
        return NextResponse.json(
          { error: 'Menambah materi bab SD memerlukan PIN orang tua.' },
          { status: 403 }
        );
      }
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

    if (parsed.data.mode === 'chapter-material') {
      if (!parsed.data.chapterId) {
        return NextResponse.json(
          { error: 'Target bab wajib dipilih.' },
          { status: 400 }
        );
      }
      const targetChapter = await prisma.chapter.findUnique({
        where: { id: parsed.data.chapterId },
        include: { subject: true },
      });
      if (!targetChapter || targetChapter.subject.childId !== child.id) {
        return NextResponse.json(
          { error: 'Bab tidak cocok dengan profil anak.' },
          { status: 404 }
        );
      }
    }

    let extractedText: string;
    try {
      extractedText = await extractLessonFromImageDataUrl(
        parsed.data.imageDataUrl,
        child.gradeLabel,
        parsed.data.mode
      );
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'PAYLOAD_TOO_LARGE') {
        return NextResponse.json(
          { error: (err as Error).message },
          { status: 413 }
        );
      }
      if (code === 'INVALID_FORMAT') {
        return NextResponse.json(
          { error: (err as Error).message },
          { status: 400 }
        );
      }
      return NextResponse.json(
        {
          error:
            'Model Vision 9Router belum merespons. Pastikan model vision aktif di 9Router.',
        },
        { status: 502 }
      );
    }

    if (parsed.data.mode === 'chapter-material' && parsed.data.chapterId) {
      const saved = await prisma.materialSource.create({
        data: {
          chapterId: parsed.data.chapterId,
          type: 'PHOTO_EXTRACT',
          title: parsed.data.title?.trim() || 'Catatan Foto Buku/LKS',
          sourceRef: 'Ekstraksi Foto Buku',
          extractedText,
        },
      });
      return NextResponse.json({
        ok: true,
        mode: 'chapter-material',
        extractedText,
        materialId: saved.id,
      });
    }

    await prisma.tutorMessage.create({
      data: {
        childId: child.id,
        context: 'HOMEWORK_TEMP',
        role: 'assistant',
        content: extractedText,
      },
    });

    return NextResponse.json({
      ok: true,
      mode: 'homework-chat',
      extractedText,
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal memproses foto.' },
      { status: 500 }
    );
  }
}
