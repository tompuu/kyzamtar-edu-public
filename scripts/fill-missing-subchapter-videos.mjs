import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PrismaClient } from '@prisma/client';

const execFileAsync = promisify(execFile);

const GRADE_QUERY_LABEL = {
  farid: 'kelas 3 SD',
  lutfi: 'kelas 5 SD',
  satria: 'kelas 11 SMA',
};

const SKIP_TITLE_RE = /\bshorts?\b|#\s*short|tiktok|reel|prank|meme|jedag jedug|roblox|minecraft|free fire|mobile legends|live streaming/i;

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
    return {
      title: String(json.title || '').trim(),
      author: String(json.author_name || '').trim(),
    };
  } catch {
    return null;
  }
}

async function searchYouTubeVideos(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=id&gl=ID`;
  let html = '';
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
    html = stdout;
  } catch {
    return [];
  }
  if (!html) return [];
  const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!match) return [];
  let data;
  try {
    data = JSON.parse(match[1]);
  } catch {
    return [];
  }

  const renderers = collectVideoRenderers(data);
  const candidates = [];
  const seen = new Set();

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

    const durText = vr.lengthText?.simpleText || '';
    const durSec = parseDurationSeconds(durText);
    // Reject Shorts/very short clips (< 60s) and overly long streams (> 45m).
    if (durSec > 0 && (durSec < 60 || durSec > 2700)) continue;

    const channel =
      vr.ownerText?.runs?.[0]?.text ||
      vr.longBylineText?.runs?.[0]?.text ||
      '';

    candidates.push({ id, title, channel, durSec });
    if (candidates.length >= 6) break;
  }

  return candidates;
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
  try {
    const allSubs = await prisma.subChapter.findMany({
      include: {
        chapter: {
          include: {
            subject: {
              include: { child: { select: { slug: true, gradeLabel: true } } },
            },
          },
        },
      },
      orderBy: [{ chapterId: 'asc' }, { orderIndex: 'asc' }],
    });

    const missing = allSubs.filter((sc) => {
      try {
        const arr = JSON.parse(sc.videosJson || '[]');
        return !Array.isArray(arr) || arr.length === 0;
      } catch {
        return true;
      }
    });

    console.log(`Found ${missing.length} sub-bab without videos (out of ${allSubs.length}).`);

    const queryCache = new Map();
    let filled = 0;
    const stillMissing = [];

    await mapLimit(missing, 5, async (sc, idx) => {
      const childSlug = sc.chapter.subject.child.slug;
      const subjName = sc.chapter.subject.name
        .replace(/\(IPAS\)/i, 'IPAS')
        .replace(/Literasi B\. Indonesia & Inggris/i, /inggris|english|reading|speaking|listening|writing|tense|voice|verbs|texts|arguments|debates/i.test(sc.title) ? 'Bahasa Inggris' : 'Bahasa Indonesia')
        .replace(/Matematika Umum/i, 'Matematika');
      const gradeLabel = GRADE_QUERY_LABEL[childSlug] || '';
      const q = `${sc.title} ${subjName} ${gradeLabel} kurikulum merdeka`;

      try {
        let candidates = queryCache.get(q);
        if (!candidates) {
          candidates = await searchYouTubeVideos(q);
          queryCache.set(q, candidates);
        }

        const picked = [];
        for (const cand of candidates) {
          if (picked.length >= 2) break;
          const verified = await verifyEmbeddable(cand.id);
          if (!verified) continue;
          picked.push({
            title: verified.title || cand.title,
            youtubeId: cand.id,
            webUrl: `https://www.youtube.com/watch?v=${cand.id}`,
          });
        }

        if (picked.length > 0) {
          await prisma.subChapter.update({
            where: { id: sc.id },
            data: { videosJson: JSON.stringify(picked) },
          });
          filled += 1;
          if ((idx + 1) % 15 === 0 || idx === missing.length - 1) {
            console.log(`  Progress: ${idx + 1}/${missing.length} checked, ${filled} filled...`);
          }
        } else {
          stillMissing.push(`${childSlug}/${sc.chapter.subject.code} > ${sc.title}`);
        }
      } catch (err) {
        stillMissing.push(`${childSlug}/${sc.chapter.subject.code} > ${sc.title} (${err.message})`);
      }
    });

    console.log(`\nDONE! Filled ${filled}/${missing.length} missing sub-bab with verified embeddable YouTube videos.`);
    if (stillMissing.length > 0) {
      console.log(`Still missing (${stillMissing.length}):`);
      for (const s of stillMissing.slice(0, 20)) console.log(`  - ${s}`);
    }

    const totalNow = allSubs.length;
    const withVidNow = allSubs.length - missing.length + filled;
    console.log(`NEW VIDEO COVERAGE: ${withVidNow}/${totalNow} sub-bab`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
