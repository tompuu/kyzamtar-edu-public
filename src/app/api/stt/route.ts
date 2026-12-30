import { NextResponse } from 'next/server';
import { requireFamilyApiSession } from '@/lib/auth/session';
import {
  getNineRouterAuthHeaders,
  getNineRouterBaseUrl,
} from '@/lib/ai/ninerouter';

export const runtime = 'nodejs';

const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const ALLOWED_AUDIO_MIME =
  /^audio\/(webm|mp4|mpeg|mp3|ogg|wav|x-wav|aac|flac)(;.*)?$/i;

export async function POST(request: Request) {
  const denied = await requireFamilyApiSession();
  if (denied) return denied;

  try {
    const formData = await request.formData();
    const audioEntry = formData.get('audio');
    if (!(audioEntry instanceof Blob)) {
      return NextResponse.json(
        { error: 'File suara tidak ditemukan.' },
        { status: 400 }
      );
    }

    if (audioEntry.size === 0) {
      return NextResponse.json(
        { error: 'Rekaman suara kosong. Coba ulangi.' },
        { status: 400 }
      );
    }

    if (audioEntry.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: 'Durasi suara terlalu panjang (maksimal 4 MB).' },
        { status: 413 }
      );
    }

    const mime = audioEntry.type || 'audio/webm';
    if (!ALLOWED_AUDIO_MIME.test(mime)) {
      return NextResponse.json(
        { error: 'Format audio tidak didukung.' },
        { status: 400 }
      );
    }

    const ext = mime.includes('mp4')
      ? 'm4a'
      : mime.includes('ogg')
        ? 'ogg'
        : mime.includes('wav')
          ? 'wav'
          : mime.includes('mpeg') || mime.includes('mp3')
            ? 'mp3'
            : 'webm';

    const upstreamForm = new FormData();
    upstreamForm.append('file', audioEntry, `voice.${ext}`);
    upstreamForm.append(
      'model',
      process.env.NINEROUTER_MODEL_STT || 'gemini/gemini-3.5-transcribe'
    );
    upstreamForm.append('language', 'id');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25_000);

    try {
      const res = await fetch(`${getNineRouterBaseUrl()}/audio/transcriptions`, {
        method: 'POST',
        headers: getNineRouterAuthHeaders(),
        body: upstreamForm,
        signal: controller.signal,
      });

      if (!res.ok) {
        return NextResponse.json(
          { error: 'Layanan pengenalan suara belum merespons.' },
          { status: 502 }
        );
      }

      const data = (await res.json()) as { text?: string };
      const text = data.text?.trim() ?? '';
      if (!text) {
        return NextResponse.json(
          { error: 'Suara belum tertangkap jelas. Coba ulangi.' },
          { status: 422 }
        );
      }

      return NextResponse.json({ ok: true, text });
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    return NextResponse.json(
      { error: 'Gagal memproses rekaman suara.' },
      { status: 500 }
    );
  }
}
