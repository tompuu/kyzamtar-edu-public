import { prisma } from '@/lib/db';

const DEFAULT_MONTHLY_LIMIT = 800_000;

export function getGoogleTtsMonthlyLimit(): number {
  const raw = Number(process.env.GOOGLE_TTS_MONTHLY_LIMIT || '');
  if (Number.isFinite(raw) && raw > 0) return Math.floor(raw);
  return DEFAULT_MONTHLY_LIMIT;
}

export function getCurrentMonthUsageKey(now = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  });
  // en-CA formats YYYY-MM
  const ym = formatter.format(now).replace(/[^0-9-]/g, '').slice(0, 7);
  return `google_tts_chars_${ym.replace('-', '_')}`;
}

export function mapEdgeVoiceToGoogleCandidates(
  edgeVoice: string,
  lang: 'id' | 'en'
): { languageCode: string; candidates: string[] } {
  const isMale = edgeVoice === 'id-ID-ArdiNeural';
  if (lang === 'en') {
    return {
      languageCode: 'en-US',
      candidates: isMale
        ? ['en-US-Chirp3-HD-Charon', 'en-US-Neural2-D', 'en-US-Wavenet-D']
        : ['en-US-Chirp3-HD-Aoede', 'en-US-Neural2-F', 'en-US-Wavenet-F'],
    };
  }
  return {
    languageCode: 'id-ID',
    candidates: isMale
      ? ['id-ID-Chirp3-HD-Charon', 'id-ID-Wavenet-B', 'id-ID-Standard-B']
      : ['id-ID-Chirp3-HD-Aoede', 'id-ID-Wavenet-A', 'id-ID-Standard-A'],
  };
}

export function isWithinGoogleTtsQuota(
  usedChars: number,
  incomingChars: number,
  limit = getGoogleTtsMonthlyLimit()
): boolean {
  return usedChars + incomingChars <= limit;
}

export async function getMonthlyGoogleTtsUsage(): Promise<{
  key: string;
  used: number;
  limit: number;
}> {
  const key = getCurrentMonthUsageKey();
  const limit = getGoogleTtsMonthlyLimit();
  const row = await prisma.appSetting.findUnique({ where: { key } });
  const used = row ? Number(row.value) || 0 : 0;
  return { key, used, limit };
}

async function addMonthlyGoogleTtsUsage(key: string, chars: number): Promise<void> {
  const row = await prisma.appSetting.findUnique({ where: { key } });
  const current = row ? Number(row.value) || 0 : 0;
  const next = String(current + chars);
  await prisma.appSetting.upsert({
    where: { key },
    create: { key, value: next },
    update: { value: next },
  });
}

export async function synthesizeGoogleCloudTts(params: {
  plainText: string;
  edgeVoice: string;
  lang: 'id' | 'en';
  speakingRate?: number;
}): Promise<Uint8Array | null> {
  const apiKey = process.env.GOOGLE_TTS_API_KEY?.trim();
  if (!apiKey) return null;

  const { key, used, limit } = await getMonthlyGoogleTtsUsage();
  if (!isWithinGoogleTtsQuota(used, params.plainText.length, limit)) {
    console.warn(
      `[api/tts] Google TTS monthly quota reached (${used}/${limit}). Falling back to Edge Neural.`
    );
    return null;
  }

  const { languageCode, candidates } = mapEdgeVoiceToGoogleCandidates(
    params.edgeVoice,
    params.lang
  );
  const endpoint = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(
    apiKey
  )}`;

  for (const voiceName of candidates) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text: params.plainText },
          voice: { languageCode, name: voiceName },
          audioConfig: {
            audioEncoding: 'MP3',
            speakingRate:
              params.speakingRate && params.speakingRate >= 0.7 && params.speakingRate <= 1.3
                ? params.speakingRate
                : 1.0,
          },
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (!res.ok) {
        if (res.status === 429 || res.status === 403 || res.status === 401) {
          console.warn(
            `[api/tts] Google TTS HTTP ${res.status}. Falling back to Edge Neural.`
          );
          return null;
        }
        // Try next voice tier (e.g. Wavenet / Standard) if Chirp3-HD voice name not found.
        continue;
      }

      const json = (await res.json()) as { audioContent?: string };
      if (!json.audioContent) continue;

      const bytes = Buffer.from(json.audioContent, 'base64');
      if (bytes.length === 0) continue;

      await addMonthlyGoogleTtsUsage(key, params.plainText.length).catch(() => {
        // Non-fatal counter error.
      });

      return new Uint8Array(bytes);
    } catch {
      continue;
    }
  }

  return null;
}
