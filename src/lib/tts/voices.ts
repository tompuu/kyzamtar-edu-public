export type TtsVoiceId =
  | 'id-ID-GadisNeural'
  | 'id-ID-ArdiNeural'
  | 'gemini-kore';
export type TtsStyleId = 'ramah' | 'normal' | 'pelan' | 'semangat';

export interface TtsVoiceOption {
  id: TtsVoiceId;
  label: string;
  shortLabel: string;
  description: string;
  supportsServerProsody: boolean;
}

export interface TtsStyleOption {
  id: TtsStyleId;
  label: string;
  description: string;
  rate: string;
  pitch: string;
  playbackRate: number;
}

export interface TtsPreference {
  voice: TtsVoiceId;
  style: TtsStyleId;
}

export const DEFAULT_TTS_VOICE: TtsVoiceId = 'id-ID-GadisNeural';
export const DEFAULT_TTS_STYLE: TtsStyleId = 'ramah';
export const MAX_TTS_CHARS = 600;
const STORAGE_KEY = 'kyzamtar_tts_pref';
export const TTS_PREF_EVENT = 'kyzamtar-tts-pref-changed';

export const TTS_VOICES: ReadonlyArray<TtsVoiceOption> = [
  {
    id: 'id-ID-GadisNeural',
    label: 'Ibu Guru Gadis',
    shortLabel: 'Ibu Gadis',
    description: 'Suara perempuan jernih dan hangat',
    supportsServerProsody: true,
  },
  {
    id: 'id-ID-ArdiNeural',
    label: 'Pak Guru Ardi',
    shortLabel: 'Pak Ardi',
    description: 'Suara laki-laki tenang dan tegas',
    supportsServerProsody: false,
  },
  {
    id: 'gemini-kore',
    label: 'Guru Gemini AI (9Router)',
    shortLabel: 'Gemini AI',
    description: 'Suara ekspresif default via 9Router (fallback Edge)',
    supportsServerProsody: false,
  },
];

export const TTS_STYLES: ReadonlyArray<TtsStyleOption> = [
  {
    id: 'ramah',
    label: 'Ramah (Guru)',
    description: 'Intonasi hangat dan jelas untuk membimbing',
    rate: '-6%',
    pitch: '+4Hz',
    playbackRate: 0.94,
  },
  {
    id: 'normal',
    label: 'Normal',
    description: 'Kecepatan dan nada standar',
    rate: '+0%',
    pitch: '+0Hz',
    playbackRate: 1.0,
  },
  {
    id: 'pelan',
    label: 'Pelan & Jelas',
    description: 'Tempo lebih pelan agar mudah diikuti',
    rate: '-16%',
    pitch: '+1Hz',
    playbackRate: 0.82,
  },
  {
    id: 'semangat',
    label: 'Ceria & Semangat',
    description: 'Tempo sedikit lebih cepat dan antusias',
    rate: '+10%',
    pitch: '+6Hz',
    playbackRate: 1.12,
  },
];

const VOICE_MAP = new Map<string, TtsVoiceOption>(
  TTS_VOICES.map((v) => [v.id, v])
);
const STYLE_MAP = new Map<string, TtsStyleOption>(
  TTS_STYLES.map((s) => [s.id, s])
);

export function resolveTtsSelection(
  voiceParam?: string | null,
  styleParam?: string | null
): {
  voice: TtsVoiceId;
  style: TtsStyleId;
  voiceOption: TtsVoiceOption;
  prosody: TtsStyleOption;
} {
  const normalizedVoiceParam =
    voiceParam === 'gemini-puck' ? 'gemini-kore' : voiceParam;
  const voiceOption =
    (normalizedVoiceParam ? VOICE_MAP.get(normalizedVoiceParam) : undefined) ??
    VOICE_MAP.get(DEFAULT_TTS_VOICE)!;
  const prosody =
    (styleParam ? STYLE_MAP.get(styleParam) : undefined) ??
    STYLE_MAP.get(DEFAULT_TTS_STYLE)!;

  return {
    voice: voiceOption.id,
    style: prosody.id,
    voiceOption,
    prosody,
  };
}

export function prepareSpeechPlainText(
  rawText: string,
  maxChars = MAX_TTS_CHARS
): string {
  const withSentenceBreaks = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\n+\s*[-*•]\s+/g, '. ')
    .replace(/\n+\s*\d+\.\s+/g, '. ')
    .replace(/\n+/g, '. ');

  const cleaned = withSentenceBreaks
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\u{1F1E6}-\u{1F1FF}]/gu, '')
    .replace(/[#*_`>]/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+&\s+/g, ' dan ')
    .replace(/\bhlm\./gi, 'halaman')
    .replace(/\bno\./gi, 'nomor')
    .replace(/\bdll\./gi, 'dan lain-lain')
    .replace(/\bdsb\./gi, 'dan sebagainya')
    .replace(/([:;!?])\s*\./g, '$1')
    .replace(/\.\s*\./g, '.')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.slice(0, maxChars).trim();
}

const EN_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'am', 'be', 'been', 'being',
  'a', 'an', 'and', 'or', 'but', 'if', 'of', 'in', 'on', 'at', 'to', 'for', 'from', 'with',
  'this', 'that', 'these', 'those', 'what', 'where', 'when', 'who', 'why', 'how',
  'my', 'your', 'his', 'her', 'our', 'their', 'it', 'its', 'you', 'we', 'they',
  'can', 'could', 'will', 'would', 'should', 'do', 'does', 'did', 'have', 'has', 'had',
  'much', 'many', 'price', 'buy', 'sell', 'book', 'pencil', 'case', 'expensive', 'cheap',
  'rupiah', 'market', 'school', 'library', 'kitchen', 'house', 'turn', 'right', 'left',
  'choose', 'answer', 'sentence', 'following', 'correct', 'true', 'false', 'read',
]);

const ID_WORDS = new Set([
  'yang', 'dan', 'atau', 'dengan', 'untuk', 'dari', 'pada', 'dalam', 'adalah', 'itu', 'ini',
  'tidak', 'bukan', 'jika', 'kalau', 'karena', 'sehingga', 'agar', 'supaya', 'tentang',
  'aku', 'kamu', 'saya', 'kita', 'kami', 'mereka', 'dia', 'sudah', 'belum', 'akan', 'bisa',
  'harus', 'boleh', 'apa', 'siapa', 'mana', 'kapan', 'mengapa', 'bagaimana', 'berapa',
  'pilih', 'jawaban', 'soal', 'berikut', 'benar', 'salah', 'kata', 'kalimat', 'cerita',
  'harga', 'buku', 'membeli', 'menjual', 'sekolah', 'rumah', 'coba', 'yuk', 'mari', 'halo',
  'hebat', 'mantap', 'pintar', 'bagus', 'sekali', 'guru', 'sekarang', 'lagi',
]);

export function detectSpeechLanguage(plainText: string): 'id' | 'en' {
  const words = plainText.toLowerCase().match(/[a-z']+/g) ?? [];
  if (words.length < 3) return 'id';
  let enHits = 0;
  let idHits = 0;
  for (const w of words) {
    if (EN_WORDS.has(w)) enHits += 1;
    if (ID_WORDS.has(w)) idHits += 1;
  }
  if (enHits >= 2 && enHits > idHits * 1.3) {
    return 'en';
  }
  return 'id';
}

export function resolveSynthesisVoiceForText(
  voice: TtsVoiceId,
  plainText: string
): { voice: string; lang: 'id' | 'en'; supportsServerProsody: boolean } {
  const lang = detectSpeechLanguage(plainText);
  const isMale = voice === 'id-ID-ArdiNeural';
  if (lang === 'en') {
    return {
      voice: isMale ? 'en-US-GuyNeural' : 'en-US-AriaNeural',
      lang: 'en',
      supportsServerProsody: true,
    };
  }
  const edgeFallback = isMale ? 'id-ID-ArdiNeural' : 'id-ID-GadisNeural';
  return {
    voice: edgeFallback,
    lang: 'id',
    supportsServerProsody: VOICE_MAP.get(edgeFallback)?.supportsServerProsody ?? true,
  };
}

export function escapeSsmlText(plainText: string): string {
  return plainText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function getSavedTtsPreference(): TtsPreference {
  if (typeof window === 'undefined') {
    return { voice: DEFAULT_TTS_VOICE, style: DEFAULT_TTS_STYLE };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { voice: DEFAULT_TTS_VOICE, style: DEFAULT_TTS_STYLE };
    }
    const parsed = JSON.parse(raw) as { voice?: string; style?: string };
    const resolved = resolveTtsSelection(parsed.voice, parsed.style);
    return { voice: resolved.voice, style: resolved.style };
  } catch {
    return { voice: DEFAULT_TTS_VOICE, style: DEFAULT_TTS_STYLE };
  }
}

export function saveTtsPreference(pref: Partial<TtsPreference>): TtsPreference {
  const current = getSavedTtsPreference();
  const resolved = resolveTtsSelection(
    pref.voice ?? current.voice,
    pref.style ?? current.style
  );
  const next: TtsPreference = {
    voice: resolved.voice,
    style: resolved.style,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(TTS_PREF_EVENT, { detail: next }));
    } catch {
      // Ignore storage quota errors in restricted webviews.
    }
  }
  return next;
}
