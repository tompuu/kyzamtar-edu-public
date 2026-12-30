import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

interface BankInput {
  prompt: string;
  options: string[];
  correctAnswer: string;
  sourceLabel: string;
}

const HINTS_BY_SUBJECT: Record<string, { hint1: string; hint2: string }> = {
  ipas: {
    hint1: 'Baca pelan-pelan kata kunci soalnya, lalu bayangkan contohnya di sekitar rumah.',
    hint2: 'Eliminasi pilihan yang tidak sesuai dengan konsep IPA atau IPS pada soal.',
  },
  bindo: {
    hint1: 'Baca kalimat soalnya dengan tenang dan temukan kata kunci utama.',
    hint2: 'Periksa ejaan, tanda baca, atau maksud kalimat pada tiap pilihan.',
  },
  pancasila: {
    hint1: 'Pikirkan sikap yang paling adil, rukun, dan menghargai orang lain.',
    hint2: 'Ingat aturan, norma, serta nilai kerja sama di rumah dan sekolah.',
  },
  matematika: {
    hint1: 'Tulis dulu angka atau bangun datar yang diketahui pada soal.',
    hint2: 'Tentukan langkah hitung yang tepat lalu cek kembali hasilmu.',
  },
  ekonomi: {
    hint1: 'Identifikasi konsep ekonomi makro, fiskal, atau moneter pada soal.',
    hint2: 'Uji hubungan sebab-akibat tiap opsi terhadap indikator ekonomi di soal.',
  },
  sosiologi: {
    hint1: 'Pahami konteks interaksi, konflik, atau integrasi sosial pada soal.',
    hint2: 'Bedakan ciri istilah sosiologi pada masing-masing pilihan jawaban.',
  },
  sejarah: {
    hint1: 'Perhatikan kronologi peristiwa, tokoh, dan latar belakang kebijakan pada soal.',
    hint2: 'Kaitkan dampak peristiwa tersebut terhadap perjalanan bangsa Indonesia.',
  },
  geografi: {
    hint1: 'Tinjau aspek keruangan, kependudukan, atau lingkungan yang dibahas pada soal.',
    hint2: 'Eliminasi pilihan yang bertentangan dengan fakta geografis Indonesia.',
  },
};

function inferMeta(fileName: string): {
  childSlug: 'farid' | 'lutfi' | 'satria';
  subjectCode: string;
} | null {
  const lower = fileName.toLowerCase();
  const childSlug = lower.startsWith('farid-')
    ? 'farid'
    : lower.startsWith('lutfi-')
      ? 'lutfi'
      : lower.startsWith('satria-')
        ? 'satria'
        : null;
  if (!childSlug) return null;

  if (lower.includes('-mtk-') || lower.includes('-matematika-')) {
    return { childSlug, subjectCode: 'matematika' };
  }
  for (const code of [
    'ipas',
    'bindo',
    'pancasila',
    'ekonomi',
    'sosiologi',
    'sejarah',
    'geografi',
  ]) {
    if (lower.includes(`-${code}-`)) {
      return { childSlug, subjectCode: code };
    }
  }
  return null;
}

function inferSemester(fileName: string): 1 | 2 {
  const lower = fileName.toLowerCase();
  if (lower.includes('-sem1-')) return 1;
  if (
    /-(nilaitempat|membandingkan|penjumlahan|pengurangan|perkalian|pembagian|kalimat)-/.test(
      lower
    )
  ) {
    return 1;
  }
  if (/pancasila-bab[12]-/.test(lower)) return 1;
  if (/lutfi-mtk-bab[1-4]-/.test(lower)) return 1;
  return 2;
}

function inferChapterTag(sourceLabel: string, fileName: string): string {
  const s = `${sourceLabel} ${fileName}`.toLowerCase();
  if (/bab\s*8|bab8/.test(s) && /ipas/.test(s)) return 'wujud zat & bunyi';
  if (/bab\s*7|bab7/.test(s) && /ipas/.test(s)) return 'cahaya & penjelajah';
  if (/bab\s*6|bab6/.test(s) && /ipas/.test(s)) return 'energi & perubahan';
  if (/bab\s*5|bab5/.test(s) && /ipas/.test(s)) return 'kebutuhan & sejarah';
  if (/kpk|fpb/.test(s)) return 'kpk fpb';
  if (/pecahan/.test(s)) return 'pecahan';
  if (/perkalian|pembagian/.test(s)) return 'perkalian';
  if (/penjumlahan|pengurangan|kalimat|nilaitempat|membandingkan/.test(s)) return 'bilangan';
  if (/sudut|keliling|bab\s*4a|bab4a|bab\s*7|bab7/.test(s) && /mtk|matematika/.test(s)) {
    return 'sudut & bangun datar';
  }
  if (/berat|bab\s*3a|bab3a/.test(s) && /mtk|matematika/.test(s)) return 'pengukuran berat';
  if (/tabel|data/.test(s) && /mtk|matematika/.test(s)) return 'data & tabel';
  if (/cacah|bab\s*9|bab9|bab\s*1/.test(s) && /mtk|matematika/.test(s)) return 'bilangan cacah';
  if (/bab\s*[1-4]|bab[1-4]/.test(s) && /pancasila/.test(s)) return `pancasila bab ${s.match(/bab\s*([1-4])/i)?.[1] ?? ''}`.trim();
  if (/bab\s*[5-8]|bab[5-8]/.test(s) && /bindo/.test(s)) return `bindo bab ${s.match(/bab\s*([5-8])/i)?.[1] ?? ''}`.trim();
  if (/tka/.test(s)) return 'tka';
  if (/sem\s*1|sem1/.test(s)) return 'umum sem 1';
  return 'umum sem 2';
}

const prisma = new PrismaClient();

async function main() {
  const baseDir = path.join(process.cwd(), 'imports', 'semester2-bank');
  const files = fs
    .readdirSync(baseDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  let totalUpserted = 0;
  for (const fileName of files) {
    const meta = inferMeta(fileName);
    if (!meta) continue;
    const semester = inferSemester(fileName);
    const raw = JSON.parse(
      fs.readFileSync(path.join(baseDir, fileName), 'utf8')
    ) as BankInput[];
    const hint = HINTS_BY_SUBJECT[meta.subjectCode] ?? HINTS_BY_SUBJECT.ipas!;

    let count = 0;
    for (const item of raw) {
      if (
        !item.prompt ||
        !Array.isArray(item.options) ||
        (item.options.length !== 3 && item.options.length !== 4) ||
        !item.correctAnswer ||
        !item.options.includes(item.correctAnswer)
      ) {
        continue;
      }

      const chapterTag = inferChapterTag(item.sourceLabel, fileName);

      await prisma.questionBank.upsert({
        where: {
          childSlug_subjectCode_prompt: {
            childSlug: meta.childSlug,
            subjectCode: meta.subjectCode,
            prompt: item.prompt.trim(),
          },
        },
        update: {
          semester,
          chapterTag,
          optionsJson: JSON.stringify(item.options),
          correctAnswer: item.correctAnswer.trim(),
          sourceLabel: item.sourceLabel,
        },
        create: {
          childSlug: meta.childSlug,
          subjectCode: meta.subjectCode,
          semester,
          chapterTag,
          prompt: item.prompt.trim(),
          optionsJson: JSON.stringify(item.options),
          correctAnswer: item.correctAnswer.trim(),
          hintLevel1: hint.hint1,
          hintLevel2: hint.hint2,
          explanation: `Kunci jawaban (${item.sourceLabel}): ${item.correctAnswer.trim()}.`,
          sourceLabel: item.sourceLabel,
        },
      });
      count += 1;
    }

    if (count > 0) {
      console.log(`${fileName} [Sem ${semester}]: ${count} soal tersimpan`);
      totalUpserted += count;
    }
  }

  const summary = await prisma.questionBank.groupBy({
    by: ['childSlug', 'subjectCode', 'semester'],
    _count: { id: true },
    orderBy: [{ childSlug: 'asc' }, { subjectCode: 'asc' }, { semester: 'asc' }],
  });
  console.log(`\nTotal upserted: ${totalUpserted}`);
  console.log('REKAP UNIK DI SQLITE (per Semester):');
  let grand = 0;
  let sem1Total = 0;
  let sem2Total = 0;
  for (const row of summary) {
    console.log(
      `  - ${row.childSlug} | ${row.subjectCode} | Sem ${row.semester}: ${row._count.id} soal`
    );
    grand += row._count.id;
    if (row.semester === 1) sem1Total += row._count.id;
    else sem2Total += row._count.id;
  }
  console.log(`GRAND TOTAL UNIK: ${grand} soal (Sem 1: ${sem1Total}, Sem 2: ${sem2Total})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
