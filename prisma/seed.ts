import { PrismaClient } from '@prisma/client';
import {
  SEED_DEFAULT_SCHEDULES,
  SEED_PROFILES,
  SEED_SUBJECTS_BY_CHILD,
} from '../src/lib/curriculum/seed-data';

const prisma = new PrismaClient();

async function main() {
  for (const profile of SEED_PROFILES) {
    const child = await prisma.childProfile.upsert({
      where: { slug: profile.slug },
      update: {
        name: profile.name,
        gradeLabel: profile.gradeLabel,
        phaseLabel: profile.phaseLabel,
        uiMode: profile.uiMode,
        avatarInitial: profile.avatarInitial,
        accentColor: profile.accentColor,
      },
      create: {
        slug: profile.slug,
        name: profile.name,
        gradeLabel: profile.gradeLabel,
        phaseLabel: profile.phaseLabel,
        uiMode: profile.uiMode,
        avatarInitial: profile.avatarInitial,
        accentColor: profile.accentColor,
      },
    });

    const subjectIdByCode: Record<string, string> = {};
    for (const subjectData of SEED_SUBJECTS_BY_CHILD[profile.slug]) {
      const subject = await prisma.subject.upsert({
        where: {
          childId_code: { childId: child.id, code: subjectData.code },
        },
        update: {
          name: subjectData.name,
          sortOrder: subjectData.sortOrder,
        },
        create: {
          childId: child.id,
          code: subjectData.code,
          name: subjectData.name,
          sortOrder: subjectData.sortOrder,
        },
      });
      subjectIdByCode[subjectData.code] = subject.id;

      for (const chapterData of subjectData.chapters) {
        const existingChapter = await prisma.chapter.findFirst({
          where: { subjectId: subject.id, title: chapterData.title },
        });
        const chapter =
          existingChapter ??
          (await prisma.chapter.create({
            data: {
              subjectId: subject.id,
              orderIndex: chapterData.orderIndex,
              semester: chapterData.semester,
              title: chapterData.title,
              goalSummary: chapterData.goalSummary,
              coreConceptsMd: chapterData.coreConceptsMd,
              flashcardsJson: JSON.stringify(chapterData.flashcards),
              isActiveThisWeek: chapterData.isActiveThisWeek,
            },
          }));

        const existingBaseMaterial = await prisma.materialSource.findFirst({
          where: { chapterId: chapter.id, type: 'KEMENDIKBUD' },
        });
        if (!existingBaseMaterial) {
          await prisma.materialSource.create({
            data: {
              chapterId: chapter.id,
              type: 'KEMENDIKBUD',
              title: `Konsep Inti: ${chapterData.title}`,
              sourceRef: `Kurikulum Merdeka ${profile.gradeLabel}`,
              extractedText: chapterData.coreConceptsMd,
            },
          });
        }

        for (const vid of chapterData.youtubeVideos ?? []) {
          const existingYt = await prisma.materialSource.findFirst({
            where: {
              chapterId: chapter.id,
              type: 'YOUTUBE',
              youtubeId: vid.youtubeId,
            },
          });
          if (!existingYt) {
            await prisma.materialSource.create({
              data: {
                chapterId: chapter.id,
                type: 'YOUTUBE',
                title: vid.title,
                youtubeId: vid.youtubeId,
                sourceRef: `https://www.youtube.com/watch?v=${vid.youtubeId}`,
                extractedText: vid.summary,
              },
            });
          }
        }
      }
    }

    for (const slot of SEED_DEFAULT_SCHEDULES[profile.slug]) {
      const subjectId = subjectIdByCode[slot.subjectCode];
      if (!subjectId) continue;
      await prisma.weeklySchedule.upsert({
        where: {
          childId_dayOfWeek_subjectId: {
            childId: child.id,
            dayOfWeek: slot.dayOfWeek,
            subjectId,
          },
        },
        update: {},
        create: {
          childId: child.id,
          dayOfWeek: slot.dayOfWeek,
          subjectId,
        },
      });
    }
  }

  console.log('Seed selesai: 3 profil anak, kurikulum, dan jadwal default siap.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
