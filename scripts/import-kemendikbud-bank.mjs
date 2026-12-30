import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const BANK_DIR = path.join(process.cwd(), 'imports', 'kemendikbud-bank');
const BAD_RE = /diary\s*guru|diaryguru|cukup memilih secara acak|topik ini tidak berkaitan|pernyataan tentang .* yang tidak perlu dipelajari/i;

function balanceTargets(count, optLen) {
  const arr = Array.from({ length: count }, (_, i) => i % optLen);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const POS_RE = /semua\s+(?:jawaban|pilihan|pernyataan|opsi|benar|salah)|tidak\s+ada\s+(?:yang\s+benar|jawaban)|a\s+dan\s+b|b\s+dan\s+c|a\s*,\s*b|di\s+atas\b/i;

function shuffleToTarget(options, correctAnswer, targetIdx) {
  if (options.some((o) => POS_RE.test(o))) return options;
  const copy = [...options];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const cur = copy.indexOf(correctAnswer);
  if (cur >= 0 && cur !== targetIdx) {
    [copy[cur], copy[targetIdx]] = [copy[targetIdx], copy[cur]];
  }
  return copy;
}

async function main() {
  const prisma = new PrismaClient();
  try {
    if (!fs.existsSync(BANK_DIR)) {
      throw new Error(`Directory not found: ${BANK_DIR}`);
    }
    const files = fs.readdirSync(BANK_DIR).filter((f) => f.endsWith('.json')).sort();
    console.log(`Found ${files.length} bank JSON files in imports/kemendikbud-bank/`);

    let inserted = 0;
    let skippedDup = 0;
    const errors = [];

    for (const file of files) {
      const fullPath = path.join(BANK_DIR, file);
      let rows;
      try {
        rows = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      } catch (e) {
        errors.push(`${file}: invalid JSON (${e.message})`);
        continue;
      }
      if (!Array.isArray(rows)) {
        errors.push(`${file}: root must be array`);
        continue;
      }

      const targets = balanceTargets(rows.length, 4);
      let fileInserted = 0;

      for (let i = 0; i < rows.length; i += 1) {
        const q = rows[i];
        const ctx = `${file}[${i}]`;
        if (!q.childSlug || !q.subjectCode || !q.chapterTag || !q.prompt || !Array.isArray(q.options) || q.options.length !== 4) {
          errors.push(`${ctx}: missing required fields or options != 4`);
          continue;
        }
        const uniqOpts = new Set(q.options.map((o) => String(o).trim()));
        if (uniqOpts.size !== 4) {
          errors.push(`${ctx}: duplicate/empty options`);
          continue;
        }
        if (!q.options.includes(q.correctAnswer)) {
          errors.push(`${ctx}: correctAnswer not in options`);
          continue;
        }
        if (BAD_RE.test(JSON.stringify(q))) {
          errors.push(`${ctx}: contains banned phrase (Diary Guru or template filler)`);
          continue;
        }

        const balancedOpts = shuffleToTarget(q.options, q.correctAnswer, targets[i] ?? (i % 4));
        try {
          await prisma.questionBank.upsert({
            where: {
              childSlug_subjectCode_prompt: {
                childSlug: String(q.childSlug),
                subjectCode: String(q.subjectCode),
                prompt: String(q.prompt).trim(),
              },
            },
            update: {
              semester: Number(q.semester) || 2,
              chapterTag: String(q.chapterTag).trim(),
              optionsJson: JSON.stringify(balancedOpts),
              correctAnswer: String(q.correctAnswer),
              hintLevel1: String(q.hintLevel1 || 'Baca kembali inti materi sub-bab ini.'),
              hintLevel2: String(q.hintLevel2 || 'Eliminasi pilihan yang tidak sesuai konsep.'),
              explanation: String(q.explanation || 'Sesuai konsep utama materi Kemendikdasmen.'),
              sourceLabel: String(q.sourceLabel || 'Kurikulum Merdeka (Buku Kemendikdasmen)'),
            },
            create: {
              childSlug: String(q.childSlug),
              subjectCode: String(q.subjectCode),
              semester: Number(q.semester) || 2,
              chapterTag: String(q.chapterTag).trim(),
              prompt: String(q.prompt).trim(),
              optionsJson: JSON.stringify(balancedOpts),
              correctAnswer: String(q.correctAnswer),
              hintLevel1: String(q.hintLevel1 || 'Baca kembali inti materi sub-bab ini.'),
              hintLevel2: String(q.hintLevel2 || 'Eliminasi pilihan yang tidak sesuai konsep.'),
              explanation: String(q.explanation || 'Sesuai konsep utama materi Kemendikdasmen.'),
              sourceLabel: String(q.sourceLabel || 'Kurikulum Merdeka (Buku Kemendikdasmen)'),
            },
          });
          fileInserted += 1;
          inserted += 1;
        } catch (err) {
          skippedDup += 1;
          errors.push(`${ctx}: DB error ${err.message}`);
        }
      }
      console.log(`  Imported ${file}: ${fileInserted}/${rows.length}`);
    }

    // Recompute exact SubChapter.questionCount from QuestionBank.chapterTag === SubChapter.title
    const subs = await prisma.subChapter.findMany({
      include: { chapter: { include: { subject: { include: { child: { select: { slug: true } } } } } } },
    });
    const qbAll = await prisma.questionBank.findMany({
      select: { childSlug: true, subjectCode: true, chapterTag: true },
    });

    const exactMap = new Map();
    for (const q of qbAll) {
      if (!q.chapterTag) continue;
      const key = `${q.childSlug}|${q.subjectCode}|${q.chapterTag}`;
      exactMap.set(key, (exactMap.get(key) || 0) + 1);
    }

    let ge10 = 0;
    let under10 = 0;
    const stillUnder = [];
    for (const s of subs) {
      const key = `${s.chapter.subject.child.slug}|${s.chapter.subject.code}|${s.title}`;
      const count = exactMap.get(key) || 0;
      await prisma.subChapter.update({
        where: { id: s.id },
        data: { questionCount: count },
      });
      if (count >= 10) ge10 += 1;
      else {
        under10 += 1;
        stillUnder.push({ key, count });
      }
    }

    // Clear stale unattempted missions so UI serves new QuestionBank questions right away.
    const missions = await prisma.dailyMission.findMany({
      include: { questions: { include: { attempts: true } } },
    });
    let cleared = 0;
    for (const m of missions) {
      if (!m.questions.some((q) => q.attempts.length > 0)) {
        await prisma.dailyMission.delete({ where: { id: m.id } });
        cleared += 1;
      }
    }

    console.log('\n=== IMPORT & AUDIT SUMMARY ===');
    console.log({
      filesProcessed: files.length,
      upserted: inserted,
      skippedOrError: skippedDup,
      validationErrors: errors.length,
      totalSubChapters: subs.length,
      subChaptersGe10: ge10,
      subChaptersUnder10: under10,
      clearedStaleMissions: cleared,
    });
    if (errors.length > 0) console.log('FIRST 15 ERRORS:', errors.slice(0, 15));
    if (stillUnder.length > 0) console.log('STILL UNDER 10 (first 20):', stillUnder.slice(0, 20));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
