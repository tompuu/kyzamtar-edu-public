import { callNineRouter } from '@/lib/ai/ninerouter';

const MAX_IMAGE_BYTES = 400 * 1024;
const ALLOWED_MIME_REGEX = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/;

export type ImageValidationResult =
  | { ok: true; byteLength: number }
  | { ok: false; code: 'INVALID_FORMAT' | 'PAYLOAD_TOO_LARGE'; message: string };

export function validateCompressedImageDataUrl(
  dataUrl: string
): ImageValidationResult {
  const match = dataUrl.trim().match(ALLOWED_MIME_REGEX);
  if (!match) {
    return {
      ok: false,
      code: 'INVALID_FORMAT',
      message: 'Format gambar harus WebP, JPEG, atau PNG hasil kompresi.',
    };
  }
  const base64Body = match[2] ?? '';
  const byteLength = Buffer.byteLength(base64Body, 'base64');
  if (byteLength > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Ukuran foto melebihi batas 400 KB. Silakan kompres atau ambil ulang foto.',
    };
  }
  return { ok: true, byteLength };
}

export async function extractLessonFromImageDataUrl(
  dataUrl: string,
  gradeLabel: string,
  mode: 'chapter-material' | 'homework-chat'
): Promise<string> {
  const validation = validateCompressedImageDataUrl(dataUrl);
  if (!validation.ok) {
    const err = new Error(validation.message) as Error & { code?: string };
    err.code = validation.code;
    throw err;
  }

  const instruction =
    mode === 'chapter-material'
      ? `Baca foto halaman buku atau LKS untuk siswa ${gradeLabel}. Ekstrak menjadi ringkasan poin materi yang jelas dalam Bahasa Indonesia (maksimal 8 poin singkat). Jangan gunakan karakter em dash.`
      : `Baca foto soal PR ini untuk siswa ${gradeLabel}. Tuliskan ulang soalnya secara singkat dan berikan PETUNJUK LANGKAH PERTAMA saja untuk membimbing siswa berpikir. DILARANG langsung memberikan jawaban akhir.`;

  return callNineRouter({
    modelTier: 'vision',
    messages: [
      {
        role: 'system',
        content: 'Kamu asisten guru les privat keluarga yang membaca foto buku cetak secara teliti.',
      },
      {
        role: 'user',
        content: [
          { type: 'text', text: instruction },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      },
    ],
    temperature: 0.3,
    timeoutMs: 25_000,
  });
}
