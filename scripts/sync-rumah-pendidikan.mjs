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

const SUBJECT_MATCHERS = {
  ipas: (name) => /ipas|ilmu pengetahuan alam dan sosial/i.test(name),
  matematika: (name) => /^matematika/i.test(name),
  bindo: (name) => /^bahasa indonesia$/i.test(name),
  pancasila: (name) => /pendidikan pancasila/i.test(name),
  binggris: (name) => /^bahasa inggris$/i.test(name),
  ekonomi: (name) => /^ekonomi$/i.test(name),
  sosiologi: (name) => /^sosiologi$/i.test(name),
  geografi: (name) => /^geografi$/i.test(name),
  sejarah: (name) => /^sejarah$/i.test(name),
  literasi: (name) => /^bahasa indonesia$|^bahasa inggris$/i.test(name),
};

const STOP_WORDS = new Set([
  'yang', 'dan', 'atau', 'dalam', 'untuk', 'dengan', 'dari', 'pada', 'aku', 'kamu',
  'kita', 'ini', 'itu', 'sebagai', 'sang', 'ayo', 'si', 'bab', 'cara', 'mengenal',
  'memahami', 'menganalisis', 'mengevaluasi', 'membedakan', 'mengetahui', 'menjadi',
  'sampai', 'lain', 'lebih', 'sekitar', 'sekitarku', 'daerahku', 'hidupku', 'diriku',
  'indonesiaku', 'kehidupan', 'sehari', 'hari', 'tentang', 'secara', 'serta',
]);

const CURATED_KEYWORDS = {
  'Bab 1: Keajaiban Tubuhku': ['pancaindra', 'mata', 'telinga', 'lidah', 'tubuh', 'indra'],
  'Bab 2: Dahulu, Kini, dan Nanti': ['tradisi', 'budaya', 'sejarah', 'perubahan', 'waktu', 'teknologi'],
  'Bab 3: Peduli dan Berbagi': ['keluarga', 'peran', 'tanggung jawab', 'interaksi', 'sehat'],
  'Bab 4: Siklus Hidup yang Menakjubkan': ['siklus hidup', 'daur hidup', 'metamorfosis', 'kupu', 'katak'],
  'Bab 5: Bijak Berbelanja Kebutuhan': ['uang', 'kebutuhan', 'ekonomi', 'jual beli', 'mata uang'],
  'Bab 6: Energi, sang Pemberi Kekuatan': ['energi', 'listrik', 'hemat', 'cahaya', 'matahari'],
  'Bab 7: Jejak Penjelajah': ['denah', 'arah mata angin', 'bentang alam', 'kenampakan alam'],
  'Wujud Zat dan Perubahannya': ['wujud', 'benda', 'cair', 'padat', 'gas', 'mencair', 'menguap'],
  'Bab 1: Bilangan Cacah sampai 1.000': ['bilangan cacah', 'nilai tempat', 'penjumlahan', 'pengurangan'],
  'Perkalian sebagai Penjumlahan Berulang': ['perkalian', 'kali', 'pembagian'],
  'Bab 2: Kalimat Matematika': ['kalimat matematika', 'penjumlahan', 'pengurangan', 'operasi hitung'],
  'Bab 3: Pengukuran Panjang dan Berat': ['pengukuran', 'panjang', 'berat', 'meter', 'kilogram', 'gram'],
  'Bab 4: Unsur-Unsur Bangun Datar': ['bangun datar', 'sudut', 'sisi', 'sejajar', 'segitiga', 'persegi'],
  'Bab 5: Penyajian Data dalam Tabel': ['data', 'tabel', 'diagram', 'piktogram'],
  'Bab 1: Ayo, Main!': ['huruf kapital', 'tanda titik', 'tanda baca', 'kalimat'],
  'Bab 2: Kawan Seiring': ['kalimat', 'kata hubung', 'persahabatan', 'cerita'],
  'Bab 3: Pengobar Semangat': ['rima', 'puisi', 'ide pokok', 'paragraf'],
  'Bab 4: Senyum di Sekitarku': ['tanda koma', 'paragraf', 'kalimat utama'],
  'Bab 5: Bola-Bola Cokelat': ['prosedur', 'poster', 'petunjuk', 'kalimat ajakan'],
  'Bab 6: Tersesat': ['arah', 'kata depan', 'petunjuk', 'larangan'],
  'Bab 7: Aku dan si Merah': ['fakta', 'kata sifat', 'tanda seru', 'dongeng', 'cerita'],
  'Ide Pokok Paragraf dan Tanda Baca': ['ide pokok', 'tanda koma', 'tanda titik', 'rima'],
  'Bab 1: Aku Anak Indonesia': ['identitas', 'pancasila', 'suku', 'bhinneka', 'indonesia'],
  'Bab 2: Aku Patuh Aturan': ['aturan', 'hak', 'kewajiban', 'patuh', 'tertib'],
  'Bab 3: Berbeda Itu Indah': ['keberagaman', 'budaya', 'toleransi', 'bhinneka', 'musyawarah'],
  'Aku, Keluarga, dan Kerja Sama': ['hak', 'kewajiban', 'keluarga', 'kerja sama', 'gotong royong'],
  'Food, Drinks, and Likes': ['food', 'drink', 'like', 'meal', 'fruit'],
  'Days, Time, and School Subjects': ['time', 'day', 'clock', 'schedule', 'school'],
  'Daily Activities and Rooms at Home': ['house', 'home', 'room', 'activity', 'daily', 'time'],
  'Places Around Town and Directions': ['place', 'town', 'direction', 'map', 'library', 'school'],
  'Bab 1: Di Mana Indonesia Berada?': ['indonesia', 'letak', 'peta', 'geografis', 'maritim', 'kepulauan'],
  'Bab 2: Majulah Daerahku!': ['ekonomi', 'daerah', 'sumber daya', 'produksi', 'distribusi'],
  'Harmoni dalam Ekosistem dan Rantai Makanan': ['ekosistem', 'rantai makanan', 'jaring', 'biotik'],
  'Bab 4: Air Sumber Kehidupan': ['siklus air', 'hujan', 'air', 'lingkungan'],
  'Bab 5: Daerahku yang Bersejarah': ['sejarah', 'budaya', 'warisan', 'candi', 'kerajaan'],
  'Bab 6: Perubahan pada Diriku': ['pernapasan', 'paru', 'pubertas', 'pertumbuhan', 'organ'],
  'Bab 7: Bermain dengan Cahaya': ['cahaya', 'cermin', 'lensa', 'mata', 'pembiasan'],
  'Cahaya, Bunyi, dan Sistem Pernapasan Manusia': ['cahaya', 'bunyi', 'pernapasan', 'paru'],
  'Bab 1: Bilangan Cacah Sampai 100.000': ['bilangan cacah', 'ribuan', 'operasi hitung', 'nilai tempat'],
  'KPK, FPB, dan Operasi Pecahan': ['kpk', 'fpb', 'faktor', 'kelipatan', 'pecahan'],
  'Bab 3: Bilangan Pecahan': ['pecahan', 'desimal', 'pembilang', 'penyebut'],
  'Bab 4: Keliling Bangun Datar': ['keliling', 'persegi', 'segitiga', 'bangun datar'],
  'Bab 5: Luas Daerah Bangun Datar': ['luas', 'segitiga', 'segiempat', 'bangun datar'],
  'Bab 6: Sudut': ['sudut', 'busur', 'lancip', 'tumpul', 'siku'],
  'Bilangan Desimal, Sudut, dan Bangun Datar': ['keliling', 'luas', 'bangun datar', 'desimal', 'sudut'],
  'Bab 8: Data': ['data', 'diagram batang', 'tabel', 'piktogram'],
  'Bab 9: Bilangan Cacah Sampai 1.000.000': ['bilangan', 'juta', 'cacah', 'nilai tempat'],
  'Bab 1: Aku yang Unik': ['sinonim', 'antonim', 'kata sifat', 'imbuhan', 'kalimat majemuk'],
  'Bab 2: Buku Jendela Dunia': ['majas', 'cerita', 'unsur', 'kalimat langsung', 'buku'],
  'Bab 3: Ekspresi Diri melalui Hobi': ['prosedur', 'imbuhan', 'surat', 'hobi'],
  'Bab 4: Belajar Berwirausaha': ['wawancara', 'idiom', 'wirausaha', 'ide pokok'],
  'Ide Pokok, Fakta, dan Opini dalam Teks': ['ide pokok', 'paragraf', 'fakta', 'opini', 'imbuhan'],
  'Bab 6: Cinta Indonesia': ['huruf kapital', 'singkatan', 'akronim', 'pengumuman'],
  'Bab 7: Sayangi Bumi': ['sebab akibat', 'ringkasan', 'lingkungan', 'poster', 'bumi'],
  'Bab 8: Bergerak Bersama': ['pantun', 'pidato', 'tanggapan', 'puisi'],
  'Bab 1: Pancasila dalam Kehidupanku': ['pancasila', 'sila', 'sejarah perumusan', 'gotong royong'],
  'Norma dalam Kehidupan Bermasyarakat': ['norma', 'aturan', 'hukum', 'musyawarah'],
  'Bab 3: Keragaman Budaya Indonesiaku': ['budaya', 'keragaman', 'bhinneka', 'wonderful indonesia'],
  'Bab 4: Aku dan Lingkungan Sekitarku': ['nkri', 'lingkungan', 'persatuan', 'gotong royong'],
  'Taste, Food, and Quantifiers': ['food', 'taste', 'sweet', 'sour', 'spicy', 'quantifier'],
  'Illnesses and Health Advice': ['health', 'illness', 'sick', 'should', 'advice', 'doctor'],
  'Describing People, Hobbies, and Prices': ['describing', 'people', 'adjective', 'hobby', 'price'],
  'Parts of Body and Comparisons': ['body', 'comparative', 'adjective', 'taller', 'compare'],
  'Badan Usaha dalam Perekonomian': ['badan usaha', 'bumn', 'bums', 'koperasi'],
  'Pendapatan Nasional dan Kesenjangan Ekonomi': ['pendapatan nasional', 'pdb', 'gini', 'kesenjangan', 'distribusi'],
  'Ketenagakerjaan dan Pengangguran': ['tenaga kerja', 'ketenagakerjaan', 'pengangguran', 'upah'],
  'Indeks Harga, Inflasi, dan Kebijakan Moneter': ['inflasi', 'indeks harga', 'moneter', 'bank sentral', 'uang'],
  'Kebijakan Fiskal, APBN, dan APBD': ['fiskal', 'apbn', 'apbd', 'pajak', 'anggaran'],
  'Perdagangan Internasional dan Pasar Modal': ['perdagangan internasional', 'pasar modal', 'saham', 'ekspor', 'kurs'],
  'Kelompok Sosial dalam Masyarakat': ['kelompok sosial', 'paguyuban', 'patembayan', 'ragam kelompok'],
  'Permasalahan Sosial dan Ketimpangan': ['masalah sosial', 'ketimpangan', 'kemiskinan', 'partikularisme', 'eksklusi'],
  'Konflik Sosial, Kekerasan, dan Integrasi': ['konflik', 'kekerasan', 'integrasi', 'mediasi', 'arbitrase', 'perdamaian'],
  'Harmoni Sosial dan Masyarakat Multikultural': ['harmoni', 'multikultural', 'inklusi', 'kohesi', 'kesetaraan'],
  'Posisi Strategis Indonesia dan Poros Maritim': ['maritim', 'strategis', 'geografis', 'sumber daya alam'],
  'Keanekaragaman Hayati Flora dan Fauna': ['flora', 'fauna', 'hayati', 'wallace', 'bioma'],
  'Dinamika Kependudukan dan Bonus Demografi': ['penduduk', 'kependudukan', 'demografi', 'migrasi'],
  'Mitigasi dan Adaptasi Bencana Alam': ['bencana', 'mitigasi', 'adaptasi', 'iklim', 'lingkungan'],
  'Kolonialisme dan Perlawanan Bangsa Indonesia': ['kolonial', 'voc', 'tanam paksa', 'perlawanan', 'belanda'],
  'Pendudukan Jepang di Indonesia': ['jepang', 'romusha', 'peta', 'pendudukan'],
  'Pergerakan Nasional Indonesia': ['pergerakan nasional', 'budi utomo', 'sumpah pemuda', 'organisasi'],
  'Proklamasi Kemerdekaan dan Pembentukan Negara': ['proklamasi', 'kemerdekaan', 'surabaya', 'ambarawa', 'rengasdengklok', 'ppki'],
  'Komposisi Fungsi dan Fungsi Invers': ['komposisi', 'invers', 'fungsi'],
  'Lingkaran: Sudut, Tali Busur, dan Garis Singgung': ['lingkaran', 'sudut pusat', 'tali busur', 'garis singgung'],
  'Matriks dan Transformasi Geometri': ['matriks', 'transformasi', 'refleksi', 'rotasi', 'translasi'],
  'Statistika dan Regresi Linear': ['statistika', 'regresi', 'korelasi', 'pencar', 'scatter'],
  'Struktur Teks Argumentasi dan Eksposisi': ['argumentasi', 'eksposisi', 'deduktif', 'induktif', 'tesis'],
  'Reading Comprehension & Main Idea': ['reading', 'main idea', 'paragraph', 'text', 'comprehension'],
  'Penalaran Bacaan dan Argumen HOTS (SNBT)': ['membaca tersirat', 'inti paragraf', 'deduktif', 'induktif', 'argumentasi'],
  'Critical Reasoning & Author Tone': ['tone', 'critical', 'argument', 'inference', 'author', 'reasoning'],
};

function getKeywords(chapterTitle, goalSummary) {
  if (CURATED_KEYWORDS[chapterTitle]) return CURATED_KEYWORDS[chapterTitle];
  return `${chapterTitle} ${goalSummary}`
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w))
    .slice(0, 8);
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

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'KyzamtarEduFamilyCatalogSync/2.0' },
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

function scoreItem(item, keywords) {
  const hay = `${item.judul} ${item.nama_unit || ''} ${item.nama_sub_unit || ''}`.toLowerCase();
  let score = 0;
  for (const kw of keywords) {
    if (hay.includes(kw.toLowerCase())) score += kw.includes(' ') ? 4 : 2;
  }
  return score;
}

function buildPublicWebUrl(item) {
  return `${WEB_BASE}/sub-unit/${item.id_sub_unit}/materi/${item.slug}`;
}

async function main() {
  const prisma = new PrismaClient();
  const detailCache = new Map();
  const getDetail = async (id) => {
    if (detailCache.has(id)) return detailCache.get(id);
    const json = await fetchJson(`${API_BASE}/materi/${id}`);
    detailCache.set(id, json.data ?? null);
    return json.data ?? null;
  };

  let addedYoutube = 0;
  let addedRefs = 0;
  const summaryLines = [
    '# Sumber Belajar Resmi Kemendikdasmen (Seluruh Bab Sem 1 & 2)',
    '',
    'Disinkronkan dari API publik `api.pendidikan.go.id/murid/materi` (tanpa login SSO) dengan pencocokan kata kunci ketat (`score > 0`).',
    '',
  ];

  try {
    for (const grade of GRADES) {
      console.log(`Fetching ${grade.slug} (${grade.label})...`);
      const allItems = await fetchAllForGrade(grade.kelasId);
      console.log(`  ${allItems.length} public items loaded.`);

      const child = await prisma.childProfile.findUnique({
        where: { slug: grade.slug },
        include: {
          subjects: {
            orderBy: { sortOrder: 'asc' },
            include: {
              chapters: {
                orderBy: [{ semester: 'asc' }, { orderIndex: 'asc' }],
                include: { materials: true },
              },
            },
          },
        },
      });
      if (!child) continue;

      summaryLines.push(`## ${child.name} (${grade.label})`);
      summaryLines.push('');

      for (const subj of child.subjects) {
        const matcher = SUBJECT_MATCHERS[subj.code];
        if (!matcher) continue;
        const subjItems = allItems.filter((it) => matcher(it.nama_mata_pelajaran || ''));
        const videos = subjItems.filter((it) => it.tipe === 'Video');
        const others = subjItems.filter((it) => it.tipe !== 'Video');

        let subjYt = 0;
        let subjPdf = 0;
        let chWithResource = 0;

        summaryLines.push(`### ${subj.name} (${subj.chapters.length} bab)`);
        summaryLines.push('');

        for (const ch of subj.chapters) {
          const keywords = getKeywords(ch.title, ch.goalSummary);
          const existingYt = new Set(ch.materials.map((m) => m.youtubeId).filter(Boolean));
          const existingRefs = new Set(ch.materials.map((m) => m.sourceRef).filter(Boolean));

          let chapterYtCount = existingYt.size;
          let chapterRefCount = ch.materials.filter((m) => m.type === 'KEMENDIKBUD' && m.sourceRef).length;

          if (chapterYtCount === 0) {
            const matchedVideos = videos
              .map((item) => ({ item, score: scoreItem(item, keywords) }))
              .filter((x) => x.score > 0)
              .sort((a, b) => b.score - a.score)
              .slice(0, 6);

            let addedHere = 0;
            for (const cand of matchedVideos) {
              if (addedHere >= 2) break;
              try {
                const d = await getDetail(cand.item.id);
                const ytId = extractYouTubeId(d?.url);
                if (!ytId || existingYt.has(ytId)) continue;
                await prisma.materialSource.create({
                  data: {
                    chapterId: ch.id,
                    type: 'YOUTUBE',
                    title: `[Kemendikdasmen] ${d.judul || cand.item.judul}`,
                    youtubeId: ytId,
                    sourceRef: buildPublicWebUrl(cand.item),
                    extractedText: (d.deskripsi || cand.item.judul).slice(0, 1000),
                    allowShorts: false,
                  },
                });
                existingYt.add(ytId);
                addedYoutube += 1;
                addedHere += 1;
                chapterYtCount += 1;
              } catch {
                continue;
              }
            }
          }

          if (chapterRefCount === 0) {
            const matchedOthers = others
              .map((item) => ({ item, score: scoreItem(item, keywords) }))
              .filter((x) => x.score > 0)
              .sort((a, b) => b.score - a.score)
              .slice(0, 2);

            for (const cand of matchedOthers) {
              try {
                const d = await getDetail(cand.item.id);
                const webUrl = buildPublicWebUrl(cand.item);
                const resourceUrl = d?.url || webUrl;
                if (existingRefs.has(resourceUrl)) continue;
                await prisma.materialSource.create({
                  data: {
                    chapterId: ch.id,
                    type: 'KEMENDIKBUD',
                    title: `[Ruang Murid - ${cand.item.tipe}] ${d?.judul || cand.item.judul}`,
                    sourceRef: resourceUrl,
                    extractedText: (d?.deskripsi || `${cand.item.tipe}: ${cand.item.judul}`).slice(0, 1000),
                  },
                });
                existingRefs.add(resourceUrl);
                addedRefs += 1;
                chapterRefCount += 1;
              } catch {
                continue;
              }
            }
          }

          subjYt += chapterYtCount;
          subjPdf += chapterRefCount;
          if (chapterYtCount > 0 || chapterRefCount > 0) chWithResource += 1;
          summaryLines.push(
            `- [Sem ${ch.semester}] **${ch.title}** (Video: ${chapterYtCount}, Modul/Interaktif: ${chapterRefCount})`
          );
        }

        summaryLines.push('');
        console.log(
          `  ${subj.code}: ${chWithResource}/${subj.chapters.length} bab terisi (Video: ${subjYt}, Modul/Interaktif: ${subjPdf})`
        );
      }
    }

    const outDoc = path.join(process.cwd(), 'docs', 'SUMBER-BELAJAR-KEMENDIKDASMEN.md');
    fs.writeFileSync(outDoc, summaryLines.join('\n'));
    console.log(`\nDONE! Added ${addedYoutube} new YouTube videos & ${addedRefs} new Ruang Murid modules.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
