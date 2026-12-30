import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const API_BASE = 'https://api.pendidikan.go.id/murid';
const WEB_BASE = 'https://murid.kemendikdasmen.go.id/sumber-belajar';

const GRADES = [
  { slug: 'farid', label: 'Kelas 3 SD', kelasId: 'aa6d8cd0-5fe8-4b33-a6ba-ffe2dfde8ff5' },
  { slug: 'lutfi', label: 'Kelas 5 SD', kelasId: '207d7af4-f524-4c23-a395-65cecb6d8610' },
  { slug: 'satria', label: 'Kelas 11 SMA', kelasId: 'c15dd4d9-07b4-4dae-9856-5724f839605c' },
];

const SUBJECT_MAP = {
  farid: [
    { code: 'ipas', match: /ipas|ilmu pengetahuan alam dan sosial/i },
    { code: 'matematika', match: /^matematika$/i },
    { code: 'bindo', match: /^bahasa indonesia$/i },
    { code: 'pancasila', match: /pendidikan pancasila/i },
    { code: 'binggris', match: /^bahasa inggris$/i },
  ],
  lutfi: [
    { code: 'matematika', match: /^matematika$/i },
    { code: 'ipas', match: /ipas|ilmu pengetahuan alam dan sosial/i },
    { code: 'bindo', match: /^bahasa indonesia$/i },
    { code: 'pancasila', match: /pendidikan pancasila/i },
    { code: 'binggris', match: /^bahasa inggris$/i },
  ],
  satria: [
    { code: 'ekonomi', match: /^ekonomi$/i },
    { code: 'sosiologi', match: /^sosiologi$/i },
    { code: 'geografi', match: /^geografi$/i },
    { code: 'sejarah', match: /^sejarah$/i },
    { code: 'matematika', match: /^matematika$/i },
    { code: 'literasi', match: /^bahasa indonesia$|^bahasa inggris$/i },
  ],
};

// Map official Ruang Murid unit names -> existing chapter titles when already seeded.
const UNIT_TO_CHAPTER_ALIAS = {
  'farid/ipas/Wujud Zat dan Perubahannya': 'Wujud Zat dan Perubahannya',
  'farid/ipas/Energi': 'Bab 6: Energi, sang Pemberi Kekuatan',
  'farid/ipas/Lokasi Daerah Tempat Tinggal': 'Bab 7: Jejak Penjelajah',
  'farid/ipas/Pancaindra': 'Bab 1: Keajaiban Tubuhku',
  'farid/ipas/Peran, Tugas, dan Interaksi Sosial': 'Bab 3: Peduli dan Berbagi',
  'farid/ipas/Siklus Hidup Makhluk Hidup': 'Bab 4: Siklus Hidup yang Menakjubkan',
  'farid/ipas/Uang dalam Kehidupan Sehari-hari': 'Bab 5: Bijak Berbelanja Kebutuhan',
  'farid/matematika/Bilangan': 'Perkalian sebagai Penjumlahan Berulang',
  'farid/matematika/Geometri': 'Bab 4: Unsur-Unsur Bangun Datar',
  'farid/matematika/Pengukuran': 'Bab 3: Pengukuran Panjang dan Berat',
  'farid/matematika/Analisis Data dan Peluang': 'Bab 5: Penyajian Data dalam Tabel',
  'farid/bindo/Tanda Baca dan Ejaan': 'Ide Pokok Paragraf dan Tanda Baca',
  'farid/bindo/Kumpulan Teks Cerita': 'Bab 3: Pengobar Semangat',
  'farid/bindo/Kumpulan Teks Informasi': 'Bab 5: Bola-Bola Cokelat',
  'farid/pancasila/Bhinneka Tunggal Ika': 'Bab 3: Berbeda Itu Indah',
  'farid/pancasila/Pancasila': 'Aku, Keluarga, dan Kerja Sama',
  'farid/pancasila/Undang-Undang Dasar Negara Republik Indonesia Tahun 1945': 'Bab 2: Aku Patuh Aturan',
  'farid/pancasila/Negara Kesatuan Republik Indonesia': 'Bab 1: Aku Anak Indonesia',
  'farid/binggris/Listening': 'Daily Activities and Rooms at Home',
  'farid/binggris/Vocabulary and Grammar': 'Food, Drinks, and Likes',
  'farid/binggris/Writing': 'Days, Time, and School Subjects',
  'farid/binggris/Speaking': 'Places Around Town and Directions',
  'lutfi/matematika/Bilangan': 'KPK, FPB, dan Operasi Pecahan',
  'lutfi/matematika/Geometri': 'Bilangan Desimal, Sudut, dan Bangun Datar',
  'lutfi/matematika/Pengukuran': 'Bab 5: Luas Daerah Bangun Datar',
  'lutfi/matematika/Analisis data dan peluang': 'Bab 8: Data',
  'lutfi/ipas/Ekosistem': 'Harmoni dalam Ekosistem dan Rantai Makanan',
  'lutfi/ipas/Bunyi dan Cahaya': 'Cahaya, Bunyi, dan Sistem Pernapasan Manusia',
  'lutfi/ipas/Letak dan Kondisi Geografis Negara Indonesia': 'Bab 1: Di Mana Indonesia Berada?',
  'lutfi/ipas/Kegiatan Ekonomi Masyarakat': 'Bab 2: Majulah Daerahku!',
  'lutfi/ipas/Pahlawan Lokal dan Warisan Perjuangan': 'Bab 5: Daerahku yang Bersejarah',
  'lutfi/ipas/Sistem Organ Tubuh Manusia': 'Bab 6: Perubahan pada Diriku',
  'lutfi/bindo/Ejaan dan Bentuk Kata': 'Bab 1: Aku yang Unik',
  'lutfi/bindo/Teks Cerita': 'Bab 8: Bergerak Bersama',
  'lutfi/bindo/Teks Informasi': 'Ide Pokok, Fakta, dan Opini dalam Teks',
  'lutfi/bindo/Ekspresi Bahasa': 'Bab 2: Buku Jendela Dunia',
  'lutfi/bindo/Kalimat': 'Bab 7: Sayangi Bumi',
  'lutfi/pancasila/Pancasila': 'Bab 1: Pancasila dalam Kehidupanku',
  'lutfi/pancasila/Undang-Undang Dasar Negara Republik Indonesia Tahun 1945': 'Norma dalam Kehidupan Bermasyarakat',
  'lutfi/pancasila/Bhinneka Tunggal Ika': 'Bab 3: Keragaman Budaya Indonesiaku',
  'lutfi/pancasila/Negara Kesatuan Republik Indonesia': 'Bab 4: Aku dan Lingkungan Sekitarku',
  'lutfi/binggris/Vocabulary and Grammar': 'Describing People, Hobbies, and Prices',
  'lutfi/binggris/Listening': 'Taste, Food, and Quantifiers',
  'lutfi/binggris/Speaking': 'Illnesses and Health Advice',
  'lutfi/binggris/Writing': 'Parts of Body and Comparisons',
  'satria/ekonomi/Uang, Inflasi, dan Kebijakan Moneter': 'Indeks Harga, Inflasi, dan Kebijakan Moneter',
  'satria/ekonomi/Kebijakan Fiskal, Anggaran, dan Perpajakan': 'Kebijakan Fiskal, APBN, dan APBD',
  'satria/ekonomi/Ekonomi Internasional': 'Perdagangan Internasional dan Pasar Modal',
  'satria/ekonomi/Ketenagakerjaan': 'Ketenagakerjaan dan Pengangguran',
  'satria/ekonomi/Pendapatan Nasional, Pertumbuhan, dan Pembangunan Ekonomi': 'Pendapatan Nasional dan Kesenjangan Ekonomi',
  'satria/ekonomi/Konsep Ekonomi dan Keuangan': 'Badan Usaha dalam Perekonomian',
  'satria/sosiologi/Konflik dan Integrasi Sosial': 'Konflik Sosial, Kekerasan, dan Integrasi',
  'satria/sosiologi/Kesetaraan, Perbedaan, dan Harmoni Sosial': 'Harmoni Sosial dan Masyarakat Multikultural',
  'satria/sosiologi/Masalah Sosial dan Upaya Pemecahannya': 'Permasalahan Sosial dan Ketimpangan',
  'satria/geografi/Dinamika Kependudukan': 'Dinamika Kependudukan dan Bonus Demografi',
  'satria/geografi/Perubahan Iklim, Kebencanaan, dan Lingkungan Hidup': 'Mitigasi dan Adaptasi Bencana Alam',
  'satria/geografi/Keuntungan Posisi Indonesia dalam Konteks Ruang dan SDA': 'Posisi Strategis Indonesia dan Poros Maritim',
  'satria/geografi/Pola Keanekaragaman Hayati di Indonesia dan Dunia': 'Keanekaragaman Hayati Flora dan Fauna',
  'satria/sejarah/Pergerakan Kebangsaan Indonesia': 'Pergerakan Nasional Indonesia',
  'satria/sejarah/Kolonialisme dan Perlawanan Bangsa Indonesia': 'Kolonialisme dan Perlawanan Bangsa Indonesia',
  'satria/sejarah/Pendudukan Jepang di Indonesia': 'Pendudukan Jepang di Indonesia',
  'satria/sejarah/Proklamasi Kemerdekaan Indonesia': 'Proklamasi Kemerdekaan dan Pembentukan Negara',
  'satria/matematika/Aljabar dan Fungsi': 'Matriks dan Transformasi Geometri',
  'satria/matematika/Geometri': 'Lingkaran: Sudut, Tali Busur, dan Garis Singgung',
  'satria/matematika/Analisis Data dan Peluang': 'Statistika dan Regresi Linear',
  'satria/literasi/Teks Nonsastra': 'Penalaran Bacaan dan Argumen HOTS (SNBT)',
  'satria/literasi/Reading': 'Reading Comprehension & Main Idea',
  'satria/literasi/Keterampilan Berbahasa dan Diskusi': 'Struktur Teks Argumentasi dan Eksposisi',
};

const STOP_WORDS = new Set([
  'yang', 'dan', 'atau', 'dalam', 'untuk', 'dengan', 'dari', 'pada', 'sebagai',
  'cara', 'mengenal', 'konsep', 'ragam', 'jenis', 'lainnya', 'teks', 'sederhana',
  'sekitar', 'kita', 'serta', 'tentang', 'using', 'texts', 'simple', 'various',
  'contexts', 'about', 'making', 'giving', 'talking', 'writing', 'reading',
]);

function inferSemesterFromUnit(unitName) {
  const lower = unitName.toLowerCase();
  if (/reformasi|orde baru|demokrasi|akuntansi|internasional|tata ruang|kerja sama|globalisasi|perubahan sosial|peluang|statistika|energi|cahaya|tata surya|wujud|bhinneka|nkri|pengukuran|analisis data|konflik|inflasi|fiskal|bencana|kependudukan|proklamasi|mempertahankan/.test(lower)) {
    return 2;
  }
  return 1;
}

function extractYouTubeId(url) {
  if (!url || /\/shorts\//i.test(url)) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const m = parsed.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
      if (m) return m[1];
    }
  } catch {
    return null;
  }
  return null;
}

function extractTokens(text) {
  return [...new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4 && !STOP_WORDS.has(w))
  )];
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'KyzamtarEduHierarchyIndexer/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchAllForGrade(kelasId) {
  const limit = 50;
  let offset = 0;
  let total = Infinity;
  const rows = [];
  while (offset < total) {
    const data = await fetchJson(`${API_BASE}/materi?kelas_id=${kelasId}&limit=${limit}&offset=${offset}`);
    const chunk = Array.isArray(data.data) ? data.data : [];
    total = data.meta?.total ?? chunk.length;
    rows.push(...chunk);
    offset += chunk.length;
    if (chunk.length === 0) break;
  }
  return rows;
}

function buildPublicWebUrl(item) {
  return `${WEB_BASE}/sub-unit/${item.id_sub_unit}/materi/${item.slug}`;
}

async function mapLimit(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

async function main() {
  const prisma = new PrismaClient();
  const detailCache = new Map();
  const getDetail = async (id) => {
    if (detailCache.has(id)) return detailCache.get(id);
    try {
      const json = await fetchJson(`${API_BASE}/materi/${id}`);
      const d = json.data ?? null;
      detailCache.set(id, d);
      return d;
    } catch {
      detailCache.set(id, null);
      return null;
    }
  };

  const bankRows = await prisma.questionBank.findMany({
    select: { childSlug: true, subjectCode: true, semester: true, prompt: true, chapterTag: true, sourceLabel: true },
  });
  const bankByKey = new Map();
  for (const r of bankRows) {
    const k = `${r.childSlug}/${r.subjectCode}`;
    if (!bankByKey.has(k)) bankByKey.set(k, []);
    bankByKey.get(k).push({
      hay: `${r.prompt} ${r.chapterTag ?? ''} ${r.sourceLabel}`.toLowerCase(),
      semester: r.semester,
    });
  }

  const report = [
    '# Indeks Lengkap Kurikulum Resmi Ruang Murid (Mapel -> Bab -> Sub-bab)',
    '',
    'Disinkronkan langsung dari API publik `api.pendidikan.go.id/murid/materi` (tanpa login SSO) dan dicocokkan dengan `QuestionBank` SQLite lokal.',
    '',
  ];

  let totalUnits = 0;
  let totalSubChapters = 0;
  let totalVideos = 0;
  let totalModules = 0;

  try {
    for (const grade of GRADES) {
      console.log(`\nFetching ${grade.slug} (${grade.label})...`);
      const allItems = await fetchAllForGrade(grade.kelasId);
      console.log(`  Loaded ${allItems.length} public Ruang Murid items.`);

      const child = await prisma.childProfile.findUnique({
        where: { slug: grade.slug },
        include: {
          subjects: {
            orderBy: { sortOrder: 'asc' },
            include: { chapters: { orderBy: { orderIndex: 'asc' } } },
          },
        },
      });
      if (!child) continue;

      report.push(`## ${child.name} (${grade.label})`);
      report.push('');

      for (const spec of SUBJECT_MAP[grade.slug]) {
        const subject = child.subjects.find((s) => s.code === spec.code);
        if (!subject) continue;

        const subjItems = allItems.filter((it) => spec.match.test(it.nama_mata_pelajaran || ''));
        const unitMap = new Map();
        for (const it of subjItems) {
          const unitName = (it.nama_unit || 'Materi Umum').trim();
          const subName = (it.nama_sub_unit || unitName).trim();
          if (!unitMap.has(unitName)) unitMap.set(unitName, new Map());
          const subMap = unitMap.get(unitName);
          if (!subMap.has(subName)) subMap.set(subName, []);
          subMap.get(subName).push(it);
        }

        const subjectBank = bankByKey.get(`${grade.slug}/${spec.code}`) || [];
        let subjSubCount = 0;
        let subjVidCount = 0;
        let subjModCount = 0;

        report.push(`### ${subject.name} (${unitMap.size} unit resmi | ${subjectBank.length} soal di bank lokal)`);
        report.push('');

        // Reload subject chapters map so newly created ones don't duplicate.
        const chapterByTitle = new Map(
          subject.chapters.map((c) => [c.title.toLowerCase(), c])
        );
        let nextOrder = Math.max(0, ...subject.chapters.map((c) => c.orderIndex)) + 1;

        for (const [unitName, subMap] of [...unitMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
          const aliasKey = `${grade.slug}/${spec.code}/${unitName}`;
          const aliasedTitle = UNIT_TO_CHAPTER_ALIAS[aliasKey];
          let chapter =
            (aliasedTitle && chapterByTitle.get(aliasedTitle.toLowerCase())) ||
            chapterByTitle.get(unitName.toLowerCase());

          if (!chapter) {
            const sem = inferSemesterFromUnit(unitName);
            const subList = [...subMap.keys()].sort().join(', ');
            chapter = await prisma.chapter.create({
              data: {
                subjectId: subject.id,
                orderIndex: nextOrder++,
                semester: sem,
                title: unitName,
                goalSummary: `Mempelajari sub-bab resmi Ruang Murid: ${subList}.`,
                coreConceptsMd: [...subMap.keys()]
                  .sort()
                  .map((s) => `- Sub-bab: ${s}.`)
                  .join('\n'),
                flashcardsJson: '[]',
                isActiveThisWeek: false,
              },
            });
            chapterByTitle.set(unitName.toLowerCase(), chapter);
            await prisma.materialSource.create({
              data: {
                chapterId: chapter.id,
                type: 'KEMENDIKBUD',
                title: `Konsep Inti: ${unitName}`,
                extractedText: `Cakupan sub-bab resmi Ruang Murid: ${subList}.`,
              },
            });
          }

          totalUnits += 1;
          report.push(`#### Bab: ${chapter.title} (Sem ${chapter.semester})`);

          const subEntries = [...subMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
          let subOrder = 1;

          for (const [subName, items] of subEntries) {
            const videoCandidates = items.filter((it) => it.tipe === 'Video').slice(0, 4);
            const moduleCandidates = items.filter((it) => it.tipe !== 'Video').slice(0, 5);

            const videoDetails = await mapLimit(videoCandidates, 6, (it) => getDetail(it.id));
            const videos = [];
            const seenYt = new Set();
            for (let i = 0; i < videoCandidates.length; i++) {
              const d = videoDetails[i];
              const ytId = extractYouTubeId(d?.url);
              if (!ytId || seenYt.has(ytId)) continue;
              seenYt.add(ytId);
              videos.push({
                title: d?.judul || videoCandidates[i].judul,
                youtubeId: ytId,
                webUrl: buildPublicWebUrl(videoCandidates[i]),
              });
              if (videos.length >= 3) break;
            }

            const modDetails = await mapLimit(moduleCandidates, 6, (it) => getDetail(it.id));
            const modules = [];
            const seenUrl = new Set();
            for (let i = 0; i < moduleCandidates.length; i++) {
              const d = modDetails[i];
              const webUrl = buildPublicWebUrl(moduleCandidates[i]);
              const url = d?.url || webUrl;
              if (seenUrl.has(url)) continue;
              seenUrl.add(url);
              modules.push({
                title: d?.judul || moduleCandidates[i].judul,
                type: moduleCandidates[i].tipe,
                url,
                webUrl,
              });
              if (modules.length >= 4) break;
            }

            const firstDesc =
              videoDetails.find((d) => d?.deskripsi)?.deskripsi ||
              modDetails.find((d) => d?.deskripsi)?.deskripsi ||
              `Materi resmi Ruang Murid untuk sub-bab ${subName}.`;

            const tokens = extractTokens(`${subName} ${unitName}`);
            const qCount = subjectBank.filter((q) =>
              tokens.some((tok) => q.hay.includes(tok))
            ).length;

            await prisma.subChapter.upsert({
              where: {
                chapterId_title: { chapterId: chapter.id, title: subName },
              },
              update: {
                orderIndex: subOrder,
                summary: String(firstDesc).replace(/\s+/g, ' ').trim().slice(0, 400),
                videosJson: JSON.stringify(videos),
                modulesJson: JSON.stringify(modules),
                questionCount: qCount,
              },
              create: {
                chapterId: chapter.id,
                orderIndex: subOrder,
                title: subName,
                summary: String(firstDesc).replace(/\s+/g, ' ').trim().slice(0, 400),
                videosJson: JSON.stringify(videos),
                modulesJson: JSON.stringify(modules),
                questionCount: qCount,
              },
            });

            subOrder += 1;
            subjSubCount += 1;
            subjVidCount += videos.length;
            subjModCount += modules.length;
            totalSubChapters += 1;
            totalVideos += videos.length;
            totalModules += modules.length;

            report.push(
              `- **${subName}** (Video: ${videos.length}, Modul/Interaktif: ${modules.length}, Soal cocok: ${qCount})`
            );
          }

          report.push('');
        }

        console.log(
          `  ${spec.code}: ${unitMap.size} unit | ${subjSubCount} sub-bab | ${subjVidCount} video YT | ${subjModCount} modul`
        );
      }
    }

    report.splice(
      4,
      0,
      `- Total unit (bab) tersinkron: **${totalUnits}**`,
      `- Total sub-bab resmi terindeks: **${totalSubChapters}**`,
      `- Total video YouTube resmi terpetakan: **${totalVideos}**`,
      `- Total modul PDF/Lab Maya/Gim Edukasi terpetakan: **${totalModules}**`,
      `- Total bank soal unik lokal: **${bankRows.length} soal**`,
      ''
    );

    const outPath = path.join(process.cwd(), 'docs', 'INDEKS-KURIKULUM-LENGKAP.md');
    fs.writeFileSync(outPath, report.join('\n'));
    console.log(
      `\nGRAND DONE! Units: ${totalUnits} | SubChapters: ${totalSubChapters} | Videos: ${totalVideos} | Modules: ${totalModules}`
    );
    console.log(`Saved full index to ${outPath}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
