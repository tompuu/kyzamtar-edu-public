import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PrismaClient } from '@prisma/client';

const execFileAsync = promisify(execFile);

const GRADE_LABEL = {
  farid: 'kelas 3 SD',
  lutfi: 'kelas 5 SD',
  satria: 'kelas 11 SMA',
};

const SKIP_TITLE_RE =
  /\bshorts?\b|#\s*short|tiktok|reel|prank|meme|jedag jedug|roblox|minecraft|free fire|mobile legends|live streaming|full album|karaoke|unboxing|mukbang/i;

const GENERIC_TOKENS = new Set([
  'yang', 'pada', 'dalam', 'untuk', 'dengan', 'atau', 'dari', 'serta', 'tentang',
  'dan', 'aku', 'kita', 'kamu', 'saya', 'itu', 'ini', 'di', 'ke', 'the', 'and',
  'for', 'my', 'your', 'in', 'of', 'to', 'a', 'an', 'bab', 'unit', 'chapter',
  'mengenal', 'memahami', 'menulis', 'membaca', 'menyimak', 'menganalisis',
  'menemukan', 'menerapkan', 'cara', 'hal', 'bagian', 'melalui', 'berbagai',
  'materi', 'kelas', 'belajar', 'video', 'pembelajaran', 'mudah', 'siswa',
  'sd', 'mi', 'smp', 'sma', 'ma', 'smk', 'fase', 'kurikulum', 'merdeka',
  'tema', 'subtema', 'semester', 'part', 'eps', 'episode', 'edisi', 'revisi',
  'pengantar', 'contoh', 'soal', 'latihan', 'pembahasan', 'menguasai', 'topik',
  'kehidupan', 'sehari', 'hari', 'indonesia', 'dunia', 'bangsa', 'daerah',
  'lingkungan', 'sekitar', 'menjelaskan', 'menentukan', 'membandingkan',
  'mengurutkan', 'menggunakan', 'berkaitan', 'bilangan', 'cacah', 'sampai',
  'hubungan', 'antar', 'baku', 'satuan', 'kegiatan', 'proses', 'secara',
  'sebagai', 'antara', 'dua', 'tiga', 'satu', 'dasar', 'umum', 'bahasa',
  'pendidikan', 'ilmu', 'pengetahuan', 'alam', 'sosial', 'ipa', 'ips', 'ipas',
  'matematika', 'mtk', 'pancasila', 'ppkn', 'pkn', 'bindo', 'binggris',
  'inggris', 'ekonomi', 'sosiologi', 'geografi', 'sejarah', 'kelas3', 'kelas5',
  'kelas11', 'kelas2', 'kelas4', 'kelas6', 'kelas10', 'kelas12',
]);

// Strip leading "A. ", "B. ", etc.
function cleanSubTitle(title) {
  return String(title || '').replace(/^[A-G]\.\s*/i, '').trim();
}

function specificTokens(str) {
  return String(str || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !GENERIC_TOKENS.has(w));
}

function isCrossSubjectMismatch(subjectCode, videoTitle) {
  const t = String(videoTitle || '').toLowerCase();
  if (subjectCode === 'bindo' && /\bmatematika\b|\bipa\b|\bfisika\b|\bkimia\b/.test(t)) return true;
  if (subjectCode === 'matematika' && /\bbahasa indonesia\b|\bpancasila\b|\bdongeng\b|\bpuisi\b/.test(t)) return true;
  if (subjectCode === 'pancasila' && /\bmatematika\b|\bpecahan\b|\bbangun datar\b|\bperkalian\b/.test(t)) return true;
  if (subjectCode === 'ipas' && /\bmatematika\b|\bbahasa inggris\b/.test(t)) return true;
  if (subjectCode === 'binggris' && /\bmatematika\b|\bpancasila\b|\bsejarah\b/.test(t)) return true;
  return false;
}

function titleRelevance(subTitle, chapterTitle, videoTitle, subjectCode) {
  if (!videoTitle || isCrossSubjectMismatch(subjectCode, videoTitle)) return 0;
  const subToks = specificTokens(cleanSubTitle(subTitle));
  const vidToks = new Set(specificTokens(videoTitle));
  const chOnlyToks = specificTokens(chapterTitle).filter((t) => !subToks.includes(t));

  let subHits = 0;
  for (const st of subToks) {
    if (vidToks.has(st)) {
      subHits += 3;
    } else {
      for (const vt of vidToks) {
        if ((st.length >= 5 && vt.includes(st)) || (vt.length >= 5 && st.includes(vt))) {
          subHits += 1.5;
          break;
        }
      }
    }
  }
  let chHits = 0;
  for (const ct of chOnlyToks) {
    if (vidToks.has(ct)) chHits += 1;
  }

  // Require at least one genuine sub-chapter specific match when subToks exist.
  if (subToks.length > 0 && subHits === 0) return 0;
  return subHits + chHits * 0.5;
}

function parseDurationSeconds(text) {
  if (!text) return 0;
  const parts = String(text).split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function collectVideoRenderers(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const item of node) collectVideoRenderers(item, out);
    return out;
  }
  if (node.videoRenderer && node.videoRenderer.videoId) {
    out.push(node.videoRenderer);
  }
  for (const val of Object.values(node)) {
    collectVideoRenderers(val, out);
  }
  return out;
}

async function verifyEmbeddable(videoId) {
  try {
    const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${videoId}`
    )}&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'KyzamtarEduVideoVerifier/1.0' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const title = String(json.title || '').trim();
    if (!title || SKIP_TITLE_RE.test(title)) return null;
    return { title, author: String(json.author_name || '').trim() };
  } catch {
    return null;
  }
}

async function searchYouTube(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=id&gl=ID`;
  try {
    const { stdout } = await execFileAsync(
      'curl',
      [
        '-sSL',
        '--max-time',
        '10',
        '-A',
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        '-H',
        'Accept-Language: id-ID,id;q=0.9,en;q=0.8',
        url,
      ],
      { maxBuffer: 12 * 1024 * 1024 }
    );
    const match = stdout.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!match) return [];
    const data = JSON.parse(match[1]);
    const renderers = collectVideoRenderers(data);
    const seen = new Set();
    const out = [];
    for (const vr of renderers) {
      const id = vr.videoId;
      if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id) || seen.has(id)) continue;
      seen.add(id);
      const navUrl = vr.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url || '';
      if (/\/shorts\//i.test(navUrl)) continue;
      const title =
        vr.title?.runs?.map((r) => r.text).join('') ||
        vr.title?.simpleText ||
        '';
      if (!title || SKIP_TITLE_RE.test(title)) continue;
      const durSec = parseDurationSeconds(vr.lengthText?.simpleText || '');
      if (durSec > 0 && (durSec < 60 || durSec > 2700)) continue;
      out.push({ id, title, durSec });
      if (out.length >= 12) break;
    }
    return out;
  } catch {
    return [];
  }
}

function getSearchSubjectName(subjectCode, subjectName, chapterTitle, subTitle) {
  if (subjectCode === 'literasi') {
    if (/b\.\s*inggris|^unit\s+\d|english|listening|speaking|reading|writing/i.test(`${chapterTitle} ${subTitle}`)) {
      return 'Bahasa Inggris';
    }
    return 'Bahasa Indonesia';
  }
  return subjectName
    .replace(/\(IPAS\)/i, 'IPAS')
    .replace(/Matematika Umum/i, 'Matematika');
}

async function mapLimit(items, concurrency, worker) {
  let cursor = 0;
  const results = new Array(items.length);
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await worker(items[i], i);
    }
  });
  await Promise.all(runners);
  return results;
}

async function main() {
  const prisma = new PrismaClient();
  const oembedCache = new Map();
  const searchCache = new Map();

  async function verifiedMeta(id) {
    if (oembedCache.has(id)) return oembedCache.get(id);
    const meta = await verifyEmbeddable(id);
    oembedCache.set(id, meta);
    return meta;
  }

  async function cachedSearch(query) {
    if (searchCache.has(query)) return searchCache.get(query);
    const hits = await searchYouTube(query);
    searchCache.set(query, hits);
    return hits;
  }

  try {
    const chapters = await prisma.chapter.findMany({
      include: {
        subject: {
          include: { child: { select: { slug: true, gradeLabel: true } } },
        },
        subChapters: { orderBy: { orderIndex: 'asc' } },
        materials: { where: { type: 'YOUTUBE' } },
      },
      orderBy: [{ subjectId: 'asc' }, { orderIndex: 'asc' }],
    });

    console.log(`Processing ${chapters.length} chapters for strict unique per-sub-bab videos...`);

    const TARGET_PER_SUB = 2; // 2 distinct verified videos per sub-bab (fast, crisp, zero sibling duplicates)
    let updatedSubs = 0;
    let totalFetched = 0;
    let processedChapters = 0;

    await mapLimit(chapters, 4, async (ch) => {
      const childSlug = ch.subject.child.slug;
      const subjectCode = ch.subject.code;
      const grade = GRADE_LABEL[childSlug] || '';
      const usedInChapter = new Set();

      // Gather existing verified candidate pool from this chapter (excluding Shorts/mismatches).
      const localPool = [];
      for (const sc of ch.subChapters) {
        try {
          for (const v of JSON.parse(sc.videosJson || '[]')) {
            if (v?.youtubeId && !SKIP_TITLE_RE.test(v.title || '') && !isCrossSubjectMismatch(subjectCode, v.title)) {
              localPool.push(v);
            }
          }
        } catch {}
      }

      // First pass: keep ONLY strongly-relevant, non-duplicate existing videos per sub-bab.
      const subAssignments = ch.subChapters.map((sc) => ({ sc, vids: [] }));
      for (const item of subAssignments) {
        const scClean = cleanSubTitle(item.sc.title);
        let current = [];
        try {
          current = JSON.parse(item.sc.videosJson || '[]');
        } catch {}

        // Rank existing videos strictly by title relevance to THIS sub-bab.
        const candidates = [...current, ...localPool]
          .filter((v) => v?.youtubeId && !usedInChapter.has(v.youtubeId))
          .reduce((acc, v) => {
            if (!acc.some((x) => x.youtubeId === v.youtubeId)) acc.push(v);
            return acc;
          }, [])
          .map((v) => ({ v, rel: titleRelevance(scClean, ch.title, v.title, subjectCode) }))
          .filter((x) => x.rel >= 3) // strict: MUST match specific sub-bab word in video title!
          .sort((a, b) => b.rel - a.rel);

        for (const c of candidates) {
          if (item.vids.length >= TARGET_PER_SUB) break;
          if (usedInChapter.has(c.v.youtubeId)) continue;
          usedInChapter.add(c.v.youtubeId);
          item.vids.push({
            title: c.v.title,
            youtubeId: c.v.youtubeId,
            webUrl: c.v.webUrl || `https://www.youtube.com/watch?v=${c.v.youtubeId}`,
          });
        }
      }

      // Second pass: search YouTube specifically for every sub-bab missing unique videos!
      for (const item of subAssignments) {
        if (item.vids.length >= TARGET_PER_SUB) continue;
        const scClean = cleanSubTitle(item.sc.title);
        const subjName = getSearchSubjectName(subjectCode, ch.subject.name, ch.title, scClean);
        const queries = [
          `${scClean} ${subjName} ${grade}`,
          `${scClean} ${ch.title.replace(/^(Bab|Chapter|Unit)\s+[IVX0-9]+:\s*/i, '').replace(/^B\.\s*(Indonesia|Inggris)\s*\|\s*/i, '')} ${grade}`,
        ];

        for (const q of queries) {
          if (item.vids.length >= TARGET_PER_SUB) break;
          const hits = await cachedSearch(q);
          // Sort hits by title relevance to THIS specific sub-bab first.
          const rankedHits = hits
            .filter((h) => !usedInChapter.has(h.id) && !isCrossSubjectMismatch(subjectCode, h.title))
            .map((h) => ({ h, rel: titleRelevance(scClean, ch.title, h.title, subjectCode) }))
            .sort((a, b) => b.rel - a.rel);

          for (const { h, rel } of rankedHits) {
            if (item.vids.length >= TARGET_PER_SUB) break;
            if (usedInChapter.has(h.id)) continue;
            // On the first video, prefer rel >= 1.5; for backup or abstract English story titles, allow top unique hit.
            if (item.vids.length > 0 && rel === 0 && q === queries[0]) continue;
            const meta = await verifiedMeta(h.id);
            if (!meta) continue;
            if (isCrossSubjectMismatch(subjectCode, meta.title)) continue;
            usedInChapter.add(h.id);
            item.vids.push({
              title: meta.title || h.title,
              youtubeId: h.id,
              webUrl: `https://www.youtube.com/watch?v=${h.id}`,
            });
            totalFetched += 1;
          }
        }
      }

      // Persist updated sub-bab videos & refresh chapter-level YOUTUBE MaterialSource cleanly.
      const chapterVideos = [];
      for (const item of subAssignments) {
        await prisma.subChapter.update({
          where: { id: item.sc.id },
          data: { videosJson: JSON.stringify(item.vids) },
        });
        updatedSubs += 1;
        if (item.vids[0]) chapterVideos.push(item.vids[0]);
      }

      await prisma.materialSource.deleteMany({
        where: { chapterId: ch.id, type: 'YOUTUBE' },
      });
      for (const cv of chapterVideos.slice(0, 4)) {
        await prisma.materialSource.create({
          data: {
            chapterId: ch.id,
            type: 'YOUTUBE',
            title: cv.title,
            sourceRef: cv.webUrl,
            youtubeId: cv.youtubeId,
            extractedText: cv.title,
            allowShorts: false,
          },
        });
      }

      processedChapters += 1;
      if (processedChapters % 10 === 0 || processedChapters === chapters.length) {
        console.log(`  Chapters: ${processedChapters}/${chapters.length} | Sub-bab updated: ${updatedSubs} | Fresh YT fetched: ${totalFetched}`);
      }
    });

    console.log(`\nDONE! Updated ${updatedSubs} sub-chapters (${totalFetched} fresh unique YouTube videos verified).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
