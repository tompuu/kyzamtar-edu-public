import type { UiMode } from '@/lib/curriculum/seed-data';

export type ComprehensionStage = 'INITIAL' | 'CLARIFY' | 'VERIFY';

export interface ComprehensionTurnInput {
  childName: string;
  uiMode: UiMode;
  chapterTitle: string;
  subChapterTitle?: string;
  coreConceptsMd: string;
  userMessage: string;
  stage: ComprehensionStage;
}

export interface ComprehensionTurnResult {
  reply: string;
  readyForQuiz: boolean;
  nextStage: ComprehensionStage;
}

const READY_MARKER_RE = /\[SIAP_LATIHAN\]/gi;

export function parseReadyMarker(rawReply: string): {
  cleanedReply: string;
  readyForQuiz: boolean;
} {
  const readyForQuiz = /\[SIAP_LATIHAN\]/i.test(rawReply);
  const cleanedReply = rawReply
    .replace(READY_MARKER_RE, '')
    .replace(/—/g, ', ')
    .trim();
  return { cleanedReply, readyForQuiz };
}

function extractBullets(coreConceptsMd: string): string[] {
  return coreConceptsMd
    .split('\n')
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter((line) => line.length > 8);
}

export function buildInitialObservationGreeting(params: {
  childName: string;
  uiMode: UiMode;
  topicTitle: string;
}): string {
  if (params.uiMode === 'JUNIOR') {
    return `Halo ${params.childName}! Tadi kamu sudah belajar materi "${params.topicTitle}". Sekarang guru cek dulu ya: sudah paham atau masih ada bagian yang bingung?`;
  }
  return `Sebelum latihan 10 soal "${params.topicTitle}" dibuka, seberapa mantap pemahamanmu? Ceritakan singkat bagian yang sudah dikuasai atau yang masih ingin dibedah.`;
}

function isConfusedMessage(msg: string): boolean {
  return /belum\s+paham|masih\s+bingung|ragu|kurang\s+jelas|ulangi|sulit|contoh|kata\s+yang\s+bingung|belum\s+mengerti/i.test(
    msg
  );
}

function isAffirmativeReady(msg: string): boolean {
  return /sudah\s+paham|sudah\s+jelas|paham\s+banget|lumayan\s+paham|mantap|siap\s+latihan|sudah\s+mengerti/i.test(
    msg
  );
}

export function evaluateLocalComprehensionTurn(
  input: ComprehensionTurnInput
): ComprehensionTurnResult {
  const topic = input.subChapterTitle || input.chapterTitle;
  const bullets = extractBullets(input.coreConceptsMd);
  const mainIdea =
    bullets[0] || `Memahami konsep utama pada materi ${topic}.`;
  const msg = input.userMessage.trim();
  const isJunior = input.uiMode === 'JUNIOR';

  // Stage 1: Check readiness first. Never unlock quiz blindly on first click without observation.
  if (input.stage === 'INITIAL') {
    if (isConfusedMessage(msg)) {
      return {
        reply: isJunior
          ? `Tidak apa-apa, ${input.childName}. Yuk kita pelan-pelan. Bagian mana yang paling bikin bingung di materi "${topic}"? Inti singkatnya: ${mainIdea} Kamu boleh klik bantuan cepat atau tulis kata yang belum jelas.`
          : `Bagus kamu jujur mengecek pemahamanmu. Di "${topic}", titik inti yang perlu dipegang adalah: ${mainIdea} Bagian mana yang paling ingin kamu bedah dulu sebelum kita masuk latihan?`,
        readyForQuiz: false,
        nextStage: 'CLARIFY',
      };
    }

    return {
      reply: isJunior
        ? `Hebat ${input.childName}! Supaya guru yakin kamu benar-benar siap, coba jawab singkat ya: menurutmu, apa satu hal penting yang kamu ingat dari "${topic}"?`
        : `Bagus. Sebelum saya buka 10 soal latihan, coba uji pemahamanmu secara singkat: jelaskan dengan bahasamu sendiri inti konsep "${topic}" dalam satu atau dua kalimat.`,
      readyForQuiz: false,
      nextStage: 'VERIFY',
    };
  }

  // Stage 2: Student asked for clarification. Give focused explanation, then invite a short check.
  if (input.stage === 'CLARIFY') {
    const secondPoint = bullets[1] || mainIdea;
    if (/contoh|kasus/i.test(msg)) {
      return {
        reply: isJunior
          ? `Siap! Bayangkan dalam kegiatan sehari-hari di rumah atau sekolah yang memakai "${topic}". Intinya: ${secondPoint} Sekarang, coba ceritakan satu contoh sederhana versi kamu untuk memastikan sudah paham ya.`
          : `Untuk konteks nyata "${topic}", coba hubungkan prinsip ini: ${secondPoint} Dengan kasus yang kamu bayangkan sendiri, bagaimana konsep itu bekerja dalam kehidupan sehari-hari?`,
        readyForQuiz: false,
        nextStage: 'VERIFY',
      };
    }
    if (/kata|istilah|sulit|bingung/i.test(msg)) {
      return {
        reply: isJunior
          ? `Kalau ada kata yang terasa sulit di "${topic}", ingat artinya dengan kalimat sederhana ini ya: ${mainIdea} Nah, menurutmu apa satu kata kunci yang paling penting dari penjelasan tadi?`
          : `Untuk merapikan istilah pada "${topic}", pegang definisi kerjanya: ${mainIdea} Coba sebutkan dengan bahasamu sendiri makna konsep utamanya sebelum latihan dibuka.`,
        readyForQuiz: false,
        nextStage: 'VERIFY',
      };
    }
    return {
      reply: isJunior
        ? `Oke, guru ulang pelan-pelan ya. Poin terpenting dari "${topic}" adalah: ${mainIdea} Sudah lebih jelas sekarang? Coba tulis atau ucapkan satu hal yang kamu tangkap.`
        : `Mari kita rapikan ringkasnya. Inti "${topic}" adalah: ${mainIdea} Jika sudah lebih jernih, rangkum satu poin kuncinya agar saya bisa membuka sesi latihan.`,
      readyForQuiz: false,
      nextStage: 'VERIFY',
    };
  }

  // Stage 3: Observe student response. Unlock only once student gives a real response or affirms clearly.
  if (isConfusedMessage(msg) && !isAffirmativeReady(msg)) {
    return {
      reply: isJunior
        ? `Oke, kita bantu sekali lagi ya. Coba ingat poin mudah ini: ${bullets[1] || mainIdea} Kalau sudah terasa lebih jelas, sebutkan satu hal yang kamu pahami ya.`
        : `Belum masalah. Pegang prinsip ini dulu: ${bullets[1] || mainIdea} Coba tuliskan satu simpulan pendekmu ketika sudah lebih jelas.`,
      readyForQuiz: false,
      nextStage: 'VERIFY',
    };
  }

  if (msg.length < 4) {
    return {
      reply: isJunior
        ? `Coba tambah sedikit lagi ya, ${input.childName}. Tulis atau ucapkan 1 kalimat pendek tentang "${topic}".`
        : 'Jawabanmu terlalu singkat untuk saya observasi. Tambahkan satu kalimat penjelasan singkat tentang konsep utamanya.',
      readyForQuiz: false,
      nextStage: 'VERIFY',
    };
  }

  return {
    reply: isJunior
      ? `Mantap sekali, ${input.childName}! Guru sudah cek dan kamu siap mengerjakan 10 soal latihan "${topic}". Klik tombol Mulai 10 Soal Inti ya!`
      : `Penjelasanmu cukup jelas dan relevan. Observasi selesai: kamu siap mengerjakan 10 soal latihan "${topic}". Silakan mulai sekarang.`,
    readyForQuiz: true,
    nextStage: 'VERIFY',
  };
}
