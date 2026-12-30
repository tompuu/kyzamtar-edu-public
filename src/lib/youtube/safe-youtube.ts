const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
]);

export type SafeYouTubeResult =
  | { ok: true; videoId: string; embedUrl: string }
  | { ok: false; reason: string };

export function parseSafeYouTubeUrl(
  rawUrl: string,
  options: { allowShorts?: boolean } = {}
): SafeYouTubeResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, reason: 'Alamat video kosong.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'Format alamat video tidak valid.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: 'Hanya tautan HTTP/HTTPS YouTube yang diizinkan.' };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(hostname)) {
    return { ok: false, reason: 'Video harus berasal dari domain resmi YouTube.' };
  }

  let videoId: string | null = null;
  if (hostname === 'youtu.be') {
    videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (parsed.pathname === '/watch') {
    videoId = parsed.searchParams.get('v');
  } else if (parsed.pathname.startsWith('/embed/')) {
    videoId = parsed.pathname.split('/')[2] ?? null;
  } else if (parsed.pathname.startsWith('/shorts/')) {
    if (!options.allowShorts) {
      return {
        ok: false,
        reason: 'YouTube Shorts diblokir demi menjaga fokus belajar anak.',
      };
    }
    videoId = parsed.pathname.split('/')[2] ?? null;
  }

  if (!videoId || !YOUTUBE_ID_REGEX.test(videoId)) {
    return { ok: false, reason: 'ID video YouTube tidak valid.' };
  }

  return {
    ok: true,
    videoId,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`,
  };
}

export function buildEmbedUrlFromId(videoId: string): string | null {
  if (!YOUTUBE_ID_REGEX.test(videoId)) return null;
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`;
}
