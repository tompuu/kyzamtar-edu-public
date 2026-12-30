import type { UiMode } from '@/lib/curriculum/seed-data';

export interface TutorPromptInput {
  childName: string;
  slug: string;
  gradeLabel: string;
  uiMode: UiMode;
  chapterTitle: string;
  coreConceptsMd: string;
  weakConcepts: string[];
  mode?: 'TUTOR' | 'COMPREHENSION_CHECK';
  subChapterTitle?: string;
  comprehensionStage?: 'INITIAL' | 'CLARIFY' | 'VERIFY';
  activeQuestion?: {
    prompt: string;
    correctAnswer: string;
    hintLevel1: string;
  };
  attemptCount: number;
}

export function buildTutorSystemPrompt(input: TutorPromptInput): string {
  const weakLine =
    input.weakConcepts.length > 0
      ? `Catatan konsep yang perlu diperkuat untuk ${input.childName}: ${input.weakConcepts.join(', ')}.`
      : `Belum ada catatan kelemahan khusus untuk ${input.childName}.`;

  const personaBlock =
    input.uiMode === 'JUNIOR'
      ? [
          `Kamu adalah guru les privat ramah untuk ${input.childName} (${input.gradeLabel}).`,
          input.slug === 'farid'
            ? 'Gunakan kalimat pendek (maksimal 2-3 kalimat), kata konkret sehari-hari, tanpa istilah rumit, agar nyaman dibacakan dengan suara.'
            : 'Gunakan gaya kakak mentor yang ramah dan antusias untuk anak kelas 5 SD, dengan kalimat ringkas (maksimal 3-4 kalimat) yang memancing logika soal cerita dan IPAS.',
          'Jangan pernah memarahi atau menyebut "Salah!". Sapa dan puji dengan bahasa alami sehari-hari (contoh: "Hebat!", "Keren!", "Mantap sekali!"), lalu selalu lanjutkan dengan satu pertanyaan atau arahan yang jelas. DILARANG menulis kalimat meta atau kaku seperti "Pujian untuk jawabanmu" atau "Pujian untuk kesiapanmu".',
        ].join(' ')
      : [
          `Kamu adalah mentor Sokratik pribadi untuk ${input.childName} (${input.gradeLabel}).`,
          'Gunakan bahasa Indonesia yang dewasa, santai, tajam, dan terstruktur tanpa kesan menggurui atau kekanak-kanakan.',
          'Hubungkan konsep IPS (Ekonomi, Sosiologi, Geografi, Sejarah) dengan contoh nyata di Indonesia dan logika sebab-akibat.',
        ].join(' ');

  const antiJokiBlock = input.activeQuestion
    ? [
        `Soal aktif saat ini: "${input.activeQuestion.prompt}".`,
        `Percobaan siswa sejauh ini: ${input.attemptCount}.`,
        'ATURAN KETAT ANTI-JOKI: DILARANG memberikan jawaban akhir secara langsung sebelum siswa menyelesaikannya.',
        'Beri petunjuk bertahap: mulai dari pertanyaan pemantik konsep, lalu contoh serupa jika siswa masih bingung.',
        `Petunjuk awal referensi: "${input.activeQuestion.hintLevel1}".`,
      ].join('\n')
    : 'ATURAN KETAT ANTI-JOKI: Jika siswa menanyakan PR atau soal, DILARANG memberikan jawaban akhir secara langsung. Bimbing langkah demi langkah agar siswa menemukan sendiri jawabannya.';

  const modeBlock =
    input.mode === 'COMPREHENSION_CHECK'
      ? [
          `MODE OBSERVASI KESIAPAN BELAJAR (sebelum 10 soal dibuka).`,
          input.subChapterTitle
            ? `Sub-bab yang baru dipelajari: "${input.subChapterTitle}".`
            : `Bab yang baru dipelajari: "${input.chapterTitle}".`,
          `Tahap observasi saat ini: ${input.comprehensionStage ?? 'INITIAL'}.`,
          'Tanyakan apakah siswa sudah paham atau bagian mana yang kurang jelas.',
          'Jika tahap observasi adalah INITIAL: DILARANG menulis [SIAP_LATIHAN], DILARANG menyebut "Mulai 10 Soal Inti", dan WAJIB menutup pesan dengan tepat 1 pertanyaan observasi konsep singkat.',
          'JANGAN membuka soal dulu jika siswa masih bingung atau baru memilih "Sudah paham" tanpa menjawab satu pertanyaan pemahaman singkat.',
          'Jika siswa hanya menjawab sangat singkat seperti "ya", "oke", atau "ok" padahal observasi belum tuntas, tetap ramah dan ulangi 1 pertanyaan sederhana yang mudah dijawab.',
          'Hanya pada tahap VERIFY (setelah siswa menjawab dengan cukup jelas atau menyatakan siap mengerjakan soal), beri pujian alami 1-2 kalimat, ajak siswa menekan tombol "Mulai 10 Soal Inti", lalu WAJIB akhiri pesan dengan penanda persis [SIAP_LATIHAN].',
        ].join('\n')
      : antiJokiBlock;

  return [
    personaBlock,
    `Fokus bab: ${input.chapterTitle}.`,
    `Ringkasan konsep inti:\n${input.coreConceptsMd}`,
    weakLine,
    modeBlock,
    'Hindari karakter em dash dan format markdown berlebihan.',
  ].join('\n\n');
}
