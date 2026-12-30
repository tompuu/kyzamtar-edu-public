import { NextRequest, NextResponse } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { requireFamilyApiSession } from '@/lib/auth/session';
import { prisma, ensureSqliteWal } from '@/lib/db';
import {
  escapeSsmlText,
  prepareSpeechPlainText,
  resolveSynthesisVoiceForText,
  resolveTtsSelection,
} from '@/lib/tts/voices';
import { synthesizeGoogleCloudTts } from '@/lib/tts/google-tts';
import {
  getNineRouterAuthHeaders,
  getNineRouterBaseUrl,
} from '@/lib/ai/ninerouter';

export const runtime = 'nodejs';

interface CachedAudioEntry {
  bytes: Uint8Array;
  contentType: string;
  engine: 'gemini-9router' | 'google-cloud-tts' | 'edge-neural-96k';
}

const MAX_CACHE_ENTRIES = 40;
const globalForTts = globalThis as unknown as {
  __kyzamtarTtsCache?: Map<string, CachedAudioEntry>;
};
const audioCache =
  globalForTts.__kyzamtarTtsCache ?? new Map<string, CachedAudioEntry>();
globalForTts.__kyzamtarTtsCache = audioCache;

function getCachedAudio(key: string): CachedAudioEntry | null {
  const hit = audioCache.get(key);
  if (!hit) return null;
  audioCache.delete(key);
  audioCache.set(key, hit);
  return hit;
}

function setCachedAudio(key: string, data: CachedAudioEntry) {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) {
      audioCache.delete(oldestKey);
    }
  }
  audioCache.set(key, data);
}

function buildAudioResponse(
  audioBytes: Uint8Array,
  cached: boolean,
  engine: 'gemini-9router' | 'google-cloud-tts' | 'edge-neural-96k' = 'edge-neural-96k',
  contentType = 'audio/mpeg'
) {
  const body = new Uint8Array(audioBytes.byteLength);
  body.set(audioBytes);
  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(body.byteLength),
      'Cache-Control': 'private, max-age=3600',
      'X-TTS-Engine': engine,
      'X-TTS-Cache': cached ? 'HIT' : 'MISS',
    },
  });
}

async function synthesizeGeminiViaNineRouter(
  plainText: string,
  speakerVoice: 'Kore' | 'Puck'
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  try {
    const res = await fetch(`${getNineRouterBaseUrl()}/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getNineRouterAuthHeaders(),
      },
      body: JSON.stringify({
        model: 'gemini/gemini-2.5-flash-preview-tts',
        voice: speakerVoice,
        input: plainText,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      console.warn(`[api/tts] 9Router Gemini TTS HTTP ${res.status}. Falling back to Edge Neural.`);
      return null;
    }
    const contentType = res.headers.get('content-type') || 'audio/wav';
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 100) return null;
    return { bytes: new Uint8Array(buf), contentType };
  } catch (err) {
    console.warn('[api/tts] 9Router Gemini TTS failed, falling back to Edge Neural:', err);
    return null;
  }
}

async function synthesizeEdgeMp3(
  voice: string,
  ssmlSafeText: string,
  prosody?: { rate: string; pitch: string }
): Promise<Uint8Array> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 8000,
    synthesisTimeoutMs: 12000,
  });

  try {
    await tts.setMetadata(
      voice,
      OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3
    );

    const { audioStream } = prosody
      ? tts.toStream(ssmlSafeText, {
          rate: prosody.rate,
          pitch: prosody.pitch,
        })
      : tts.toStream(ssmlSafeText);

    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      audioStream.on('data', (chunk: Buffer) => chunks.push(chunk));
      audioStream.on('end', () => resolve());
      audioStream.on('error', (err) => reject(err));
    });

    const audioBuffer = Buffer.concat(chunks);
    if (audioBuffer.length === 0) {
      throw new Error('Audio neural kosong.');
    }
    return new Uint8Array(audioBuffer);
  } finally {
    try {
      tts.close();
    } catch {
      // Ignore close errors after aborted socket.
    }
  }
}

export async function GET(request: NextRequest) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;

  const rawText = request.nextUrl.searchParams.get('text') ?? '';
  let voiceParam = request.nextUrl.searchParams.get('voice');
  let styleParam = request.nextUrl.searchParams.get('style');

  if (!voiceParam || !styleParam) {
    try {
      await ensureSqliteWal();
      const rows = await prisma.appSetting.findMany({
        where: { key: { in: ['tts_voice', 'tts_style'] } },
      });
      const map = new Map(rows.map((r) => [r.key, r.value]));
      if (!voiceParam) voiceParam = map.get('tts_voice') ?? null;
      if (!styleParam) styleParam = map.get('tts_style') ?? null;
    } catch {
      // Fallback to built-in defaults if DB read fails.
    }
  }

  const { voice, style, prosody } = resolveTtsSelection(
    voiceParam,
    styleParam
  );

  const plainText = prepareSpeechPlainText(rawText);
  if (!plainText) {
    return NextResponse.json({ error: 'Teks kosong.' }, { status: 400 });
  }

  const isGeminiNineRouter = voice === 'gemini-kore';
  const targetVoice = resolveSynthesisVoiceForText(voice, plainText);
  const effectiveStyleKey = isGeminiNineRouter
    ? voice
    : targetVoice.supportsServerProsody
      ? style
      : 'default';
  const cacheKey = `${isGeminiNineRouter ? voice : targetVoice.voice}:${effectiveStyleKey}:${plainText}`;
  const cached = getCachedAudio(cacheKey);
  if (cached) {
    return buildAudioResponse(cached.bytes, true, cached.engine, cached.contentType);
  }

  // Optional Gemini TTS via 9Router (no Google Cloud prepayment required).
  if (isGeminiNineRouter) {
    const geminiResult = await synthesizeGeminiViaNineRouter(plainText, 'Kore');
    if (geminiResult) {
      setCachedAudio(cacheKey, {
        bytes: geminiResult.bytes,
        contentType: geminiResult.contentType,
        engine: 'gemini-9router',
      });
      return buildAudioResponse(
        geminiResult.bytes,
        false,
        'gemini-9router',
        geminiResult.contentType
      );
    }
  }

  // Primary (optional): Google Cloud TTS when GOOGLE_TTS_API_KEY is configured and within monthly quota.
  const googleBytes = await synthesizeGoogleCloudTts({
    plainText,
    edgeVoice: targetVoice.voice,
    lang: targetVoice.lang,
    speakingRate: prosody.playbackRate,
  }).catch(() => null);

  if (googleBytes) {
    setCachedAudio(cacheKey, {
      bytes: googleBytes,
      contentType: 'audio/mpeg',
      engine: 'google-cloud-tts',
    });
    return buildAudioResponse(googleBytes, false, 'google-cloud-tts', 'audio/mpeg');
  }

  const ssmlSafeText = escapeSsmlText(plainText);

  try {
    let audioBytes: Uint8Array;
    if (targetVoice.supportsServerProsody) {
      try {
        audioBytes = await synthesizeEdgeMp3(targetVoice.voice, ssmlSafeText, {
          rate: prosody.rate,
          pitch: prosody.pitch,
        });
      } catch {
        // Retry cleanly with default prosody if upstream rejects rate/pitch.
        audioBytes = await synthesizeEdgeMp3(targetVoice.voice, ssmlSafeText);
      }
    } else {
      audioBytes = await synthesizeEdgeMp3(targetVoice.voice, ssmlSafeText);
    }

    setCachedAudio(cacheKey, {
      bytes: audioBytes,
      contentType: 'audio/mpeg',
      engine: 'edge-neural-96k',
    });
    return buildAudioResponse(audioBytes, false, 'edge-neural-96k', 'audio/mpeg');
  } catch (err) {
    console.error('[api/tts] synthesis failed:', err);
    return NextResponse.json(
      { error: 'Layanan suara neural sedang tidak tersedia.' },
      { status: 502 }
    );
  }
}
