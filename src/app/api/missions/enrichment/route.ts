import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireFamilyApiSession } from '@/lib/auth/session';
import { prisma, ensureSqliteWal } from '@/lib/db';
import { generateEnrichmentQuestions } from '@/lib/ai/enrichment';
import type { UiMode } from '@/lib/curriculum/seed-data';

const EnrichmentRequestSchema = z.object({
  childSlug: z.enum(['lutfi', 'farid', 'satria']),
  chapterId: z.string().min(1),
  subChapterTitle: z.string().optional(),
});

export async function POST(request: Request) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;
  await ensureSqliteWal();
  try {
    const body = await request.json();
    const parsed = EnrichmentRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Permintaan pengayaan tidak valid.' },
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

    const chapter = await prisma.chapter.findUnique({
      where: { id: parsed.data.chapterId },
      include: { subject: true },
    });
    if (!chapter) {
      return NextResponse.json(
        { error: 'Bab tidak ditemukan.' },
        { status: 404 }
      );
    }

    const result = await generateEnrichmentQuestions({
      childName: child.name,
      gradeLabel: child.gradeLabel,
      uiMode: (child.uiMode === 'SCHOLAR' ? 'SCHOLAR' : 'JUNIOR') as UiMode,
      subjectName: chapter.subject.name,
      chapterTitle: chapter.title,
      subChapterTitle: parsed.data.subChapterTitle,
      coreConceptsMd: chapter.coreConceptsMd,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyiapkan soal pengayaan.' },
      { status: 500 }
    );
  }
}
