import { z } from 'zod';
import { callNineRouter } from '@/lib/ai/ninerouter';
import type { UiMode } from '@/lib/curriculum/seed-data';
import { shuffleOptionsSafely } from '@/lib/ai/mission-generator';

export interface EnrichmentQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  hint: string;
  explanation: string;
  levelLabel: string;
}

export interface ReflectionQuestionStat {
  prompt: string;
  conceptTag: string;
  attemptsCount: number;
  solved: boolean;
}

export interface ReflectionSummary {
  total: number;
  firstTryCount: number;
  retryTags: string[];
  greeting: string;
  reviewNote: string;
}

const EnrichmentItemSchema = z.object({
  prompt: z.string().min(8),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.string().min(1),
  hint: z.string().min(5),
  explanation: z.string().min(8),
});

const EnrichmentPayloadSchema = z.object({
  title: z.string().min(3),
  questions: z.array(EnrichmentItemSchema).min(3).max(5),
});

export function buildReflectionSummary(params: {
  childName: string;
  uiMode: UiMode;
  topicTitle: string;
  stats: ReflectionQuestionStat[];
}): ReflectionSummary {
  const total = params.stats.length;
  const firstTryCount = params.stats.filter(
    (s) => s.solved && s.attemptsCount === 1
  ).length;
  const retryItems = params.stats.filter((s) => s.attemptsCount > 1);
  const retryTags = Array.from(
    new Set(retryItems.map((r) => r.conceptTag).filter(Boolean))
  ).slice(0, 3);

  const isJunior = params.uiMode === 'JUNIOR';
  const greeting = isJunior
    ? retryTags.length === 0
      ? `Wah hebat ${params.childName}! Semua ${total} soal "${params.topicTitle}" langsung benar di percobaan pertama. Gimana rasanya, masih semangat coba tantangan ekstra atau cukup dulu buat hari ini?`
      : `Keren ${params.childName}, semua ${total} soal "${params.topicTitle}" tuntas! Kamu langsung tepat di ${firstTryCount} soal pertama, dan tadi sempat mencoba ulang di ${retryItems.length} soal. Mau ulang sebentar, coba tantangan ekstra, atau istirahat?`
    : retryTags.length === 0
      ? `Hasil solid, ${params.childName}. ${total}/${total} tuntas di percobaan pertama untuk "${params.topicTitle}". Mau lanjut 5 soal pengayaan HOTS (+1 level) atau cukup di sini dulu?`
      : `Mantap, ${params.childName}: ${total}/${total} tuntas (${firstTryCount} langsung tepat di percobaan pertama). Sebelum tutup atau lanjut pengayaan opsional, mau meninjau ulang konsep yang sempat tertahan?`;

  const reviewNote =
    retryTags.length > 0
      ? `Bagian yang tadi sempat dicoba ulang: ${retryTags.join(', ')}. Baca ulang inti konsepnya pelan-pelan, lalu bandingkan kata kunci tiap opsi dengan contoh sehari-hari.`
      : `Seluruh soal pada "${params.topicTitle}" sudah kamu kuasai dengan baik. Kamu sudah siap kalau ingin mencoba variasi soal yang lebih menantang.`;

  return {
    total,
    firstTryCount,
    retryTags,
    greeting,
    reviewNote,
  };
}

function extractBullets(coreConceptsMd: string): string[] {
  return coreConceptsMd
    .split('\n')
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter((line) => line.length > 10);
}

export function buildLocalEnrichmentQuestions(params: {
  uiMode: UiMode;
  chapterTitle: string;
  subChapterTitle?: string;
  coreConceptsMd: string;
}): { title: string; questions: EnrichmentQuestion[]; sourceMode: 'LOCAL_FALLBACK' } {
  const topic = params.subChapterTitle || params.chapterTitle;
  const bullets = extractBullets(params.coreConceptsMd);
  const concept = bullets[0] || `konsep inti pada ${topic}`;
  const concept2 = bullets[1] || concept;
  const isJunior = params.uiMode === 'JUNIOR';
  const levelLabel = isJunior ? 'Bonus +1 Level' : 'Pengayaan HOTS';

  const raw: Array<Omit<EnrichmentQuestion, 'id' | 'levelLabel'>> = isJunior
    ? [
        {
          prompt: `Tantangan 1: Jika temanmu belum mengerti "${topic}", cara terbaik untuk menjelaskannya adalah dengan...`,
          options: [
            `Mengaitkan dengan contoh nyata dan menjelaskan bahwa ${concept.replace(/\.$/, '')}.`,
            'Menyuruhnya menebak jawaban tanpa membaca materi.',
            'Menghafalkan nomor halaman buku saja.',
            'Mengatakan bahwa materi ini tidak ada gunanya.',
          ],
          correctAnswer: `Mengaitkan dengan contoh nyata dan menjelaskan bahwa ${concept.replace(/\.$/, '')}.`,
          hint: 'Pilih cara belajar yang membuat konsep mudah dibayangkan.',
          explanation: `Menjelaskan dengan contoh nyata membantu memahami inti materi: ${concept}`,
        },
        {
          prompt: `Tantangan 2: Saat mengerjakan soal cerita yang lebih panjang tentang "${topic}", langkah pertama yang paling cerdas adalah...`,
          options: [
            'Mencari informasi penting dan kata kunci yang ditanyakan.',
            'Langsung memilih opsi yang kalimatnya paling panjang.',
            'Melompati kalimat pertanyaan di bagian akhir.',
            'Menjawab cepat tanpa mengecek ulang.',
          ],
          correctAnswer: 'Mencari informasi penting dan kata kunci yang ditanyakan.',
          hint: 'Pikirkan kebiasaan teliti sebelum menghitung atau memilih jawaban.',
          explanation: 'Menemukan kata kunci di soal cerita mencegah salah paham saat soal dibuat lebih menantang.',
        },
        {
          prompt: `Tantangan 3: Pernyataan mana yang menunjukkan bahwa kamu benar-benar menguasai "${topic}"?`,
          options: [
            'Bisa menjelaskan kembali dengan bahasa sendiri dan memberi contoh baru.',
            'Hanya bisa menyalin catatan kata demi kata dari papan tulis.',
            'Mengingat warna sampul buku paket tanpa tahu isinya.',
            'Berhenti mencoba saat bertemu soal yang sedikit berbeda.',
          ],
          correctAnswer: 'Bisa menjelaskan kembali dengan bahasa sendiri dan memberi contoh baru.',
          hint: 'Tanda paham sejati bukan sekadar hafal.',
          explanation: 'Pemahaman yang kuat terlihat saat kamu mampu menerapkan konsep ke situasi baru.',
        },
        {
          prompt: `Tantangan 4: Dalam kegiatan sehari-hari, bagaimana kita memakai ide dari "${topic}"?`,
          options: [
            `Menerapkan pemahaman seperti ${concept2.replace(/\.$/, '')} saat menghadapi masalah nyata.`,
            'Menyimpan konsep hanya untuk ujian lalu melupakannya.',
            'Menghindari diskusi bersama teman atau orang tua.',
            'Menebak secara acak tanpa melihat petunjuk.',
          ],
          correctAnswer: `Menerapkan pemahaman seperti ${concept2.replace(/\.$/, '')} saat menghadapi masalah nyata.`,
          hint: 'Hubungkan pelajaran di kelas dengan aktivitas di rumah atau sekolah.',
          explanation: `Konsep sekolah menjadi lebih mudah diingat bila dihubungkan dengan praktik nyata: ${concept2}`,
        },
        {
          prompt: `Tantangan 5: Jika kamu mendapat soal variasi baru pada "${topic}" dan awalnya bingung, langkah yang paling tepat adalah...`,
          options: [
            'Memecah soal menjadi langkah kecil lalu menguji satu per satu.',
            'Langsung menyerah sebelum mencoba satu langkah pun.',
            'Menghapus seluruh catatan materi yang sudah dipelajari.',
            'Meminta orang lain mengerjakan seluruh soal sampai selesai.',
          ],
          correctAnswer: 'Memecah soal menjadi langkah kecil lalu menguji satu per satu.',
          hint: 'Soal sulit selalu lebih mudah jika dibagi menjadi bagian kecil.',
          explanation: 'Memecah masalah menjadi langkah kecil melatih logika dan membuatmu makin percaya diri di level lebih tinggi.',
        },
      ]
    : [
        {
          prompt: `Pengayaan 1 (${topic}): Strategi analisis paling tepat ketika menghadapi studi kasus baru dengan dua faktor yang saling bertolak belakang adalah...`,
          options: [
            'Memetakan hubungan sebab-akibat tiap faktor lalu menimbang dampak jangka pendek dan jangka panjang.',
            'Memilih faktor yang paling sering disebut di berita tanpa memeriksa bukti.',
            'Mengabaikan konteks lokal dan langsung menyamakan semua kasus.',
            'Menyimpulkan dari satu asumsi tunggal tanpa uji silang.',
          ],
          correctAnswer: 'Memetakan hubungan sebab-akibat tiap faktor lalu menimbang dampak jangka pendek dan jangka panjang.',
          hint: 'Pendekatan HOTS menilai keterkaitan antarfaktor, bukan hafalan definisi.',
          explanation: 'Analisis multi-faktor membantu melihat trade-off secara objektif pada kasus nyata.',
        },
        {
          prompt: `Pengayaan 2 (${topic}): Mengapa konsep "${concept.replace(/\.$/, '')}" tetap perlu diuji dengan konteks Indonesia sebelum ditarik kesimpulan umum?`,
          options: [
            'Karena kondisi sosial, ekonomi, atau geografis lokal dapat memodifikasi hasil akhir suatu teori.',
            'Karena teori dasar tidak pernah bisa diterapkan di mana pun.',
            'Karena data lokal hanya penting untuk hafalan judul bab.',
            'Karena kesimpulan umum wajib menolak semua bukti empiris.',
          ],
          correctAnswer: 'Karena kondisi sosial, ekonomi, atau geografis lokal dapat memodifikasi hasil akhir suatu teori.',
          hint: 'Bandingkan asumsi ideal di buku teks dengan kenyataan lapangan.',
          explanation: 'Kontekstualisasi menjaga penalaran tetap akurat dan relevan saat diuji pada soal setara SNBT.',
        },
        {
          prompt: `Pengayaan 3 (${topic}): Ciri utama argumen yang kuat ketika membahas topik ini secara kritis adalah...`,
          options: [
            'Memadukan klaim jelas, data pendukung relevan, dan penjelasan mekanisme logisnya.',
            'Menggunakan kalimat emosional panjang tanpa menyertakan bukti.',
            'Mengulang definisi buku teks secara identik tanpa analisis.',
            'Menutup kemungkinan sudut pandang alternatif dari disiplin lain.',
          ],
          correctAnswer: 'Memadukan klaim jelas, data pendukung relevan, dan penjelasan mekanisme logisnya.',
          hint: 'Ingat tiga pilar argumen: klaim, bukti, dan penalaran.',
          explanation: 'Argumen analitis kuat karena menyambungkan fakta terukur dengan mekanisme sebab-akibat.',
        },
        {
          prompt: `Pengayaan 4 (${topic}): Apabila muncul data yang tampak menyimpang dari dugaan awal tentang "${concept2.replace(/\.$/, '')}", sikap analitis terbaik adalah...`,
          options: [
            'Memeriksa validitas data serta mencari variabel lain yang mungkin berperan.',
            'Membuang data tersebut agar sesuai dengan dugaan awal.',
            'Menyalahkan instrumen tanpa melakukan pengecekan ulang.',
            'Menghentikan seluruh analisis dan memilih jawaban paling panjang.',
          ],
          correctAnswer: 'Memeriksa validitas data serta mencari variabel lain yang mungkin berperan.',
          hint: 'Anomali data sering menyimpan petunjuk paling bernilai.',
          explanation: 'Sikap ilmiah dan kritis menuntut pengecekan bukti dan identifikasi variabel perancu.',
        },
        {
          prompt: `Pengayaan 5 (${topic}): Indikator paling nyata bahwa pemahamanmu sudah siap naik ke soal level SNBT adalah...`,
          options: [
            'Mampu membedakan opsi pengecoh yang terdengar masuk akal lewat logika konsep.',
            'Hanya mampu menjawab soal jika bunyi kalimatnya persis sama dengan catatan.',
            'Menghafal urutan huruf jawaban benar dari latihan sebelumnya.',
            'Melewati pembahasan karena merasa sudah cukup hanya dari skor akhir.',
          ],
          correctAnswer: 'Mampu membedakan opsi pengecoh yang terdengar masuk akal lewat logika konsep.',
          hint: 'Soal HOTS/SNBT biasanya punya beberapa opsi yang sekilas mirip.',
          explanation: 'Ketajaman mengeliminasi distraktor berdasarkan konsep inti adalah kunci penguasaan level lanjut.',
        },
      ];

  const questions: EnrichmentQuestion[] = raw.map((item, idx) => {
    const shuffled = shuffleOptionsSafely(item.options);
    return {
      id: `enrich-${idx + 1}`,
      ...item,
      options: shuffled,
      levelLabel,
    };
  });

  return {
    title: `Pengayaan Opsional: ${topic}`,
    questions,
    sourceMode: 'LOCAL_FALLBACK',
  };
}

function extractJsonObject(raw: string): string {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start >= 0 && end > start) {
    return raw.slice(start, end + 1);
  }
  return raw;
}

export async function generateEnrichmentQuestions(params: {
  childName: string;
  gradeLabel: string;
  uiMode: UiMode;
  subjectName: string;
  chapterTitle: string;
  subChapterTitle?: string;
  coreConceptsMd: string;
}): Promise<{
  title: string;
  questions: EnrichmentQuestion[];
  sourceMode: 'NINEROUTER' | 'LOCAL_FALLBACK';
}> {
  const topic = params.subChapterTitle || params.chapterTitle;
  const levelLabel = params.uiMode === 'JUNIOR' ? 'Bonus +1 Level' : 'Pengayaan HOTS';

  const prompt = [
    `Buat tepat 5 soal pengayaan OPSIONAL (+1 tingkat kesulitan) dalam Bahasa Indonesia untuk ${params.childName} (${params.gradeLabel}).`,
    `Mapel: ${params.subjectName}. Materi: ${topic}.`,
    params.uiMode === 'JUNIOR'
      ? 'Gaya: naik 1 tingkat dari latihan dasar (soal cerita penalaran seru, tetap ramah usia SD dan tidak memakai istilah kuliah).'
      : 'Gaya: HOTS analitis setara SNBT/UTBK berbasis kasus nyata di Indonesia.',
    `Konsep inti:\n${params.coreConceptsMd}`,
    'Kembalikan HANYA JSON valid:',
    '{"title":"Judul pengayaan singkat","questions":[{"prompt":"...","options":["A","B","C","D"],"correctAnswer":"harus persis sama dengan salah satu options","hint":"petunjuk tanpa bocor jawaban","explanation":"pembahasan jelas"}]}',
  ].join('\n\n');

  try {
    const raw = await callNineRouter({
      modelTier: params.uiMode === 'SCHOLAR' ? 'reasoning' : 'fast',
      messages: [
        {
          role: 'system',
          content:
            'Kamu guru les privat Kurikulum Merdeka. Balas hanya JSON valid tanpa markdown fence dan tanpa em dash.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.5,
      timeoutMs: 45_000,
    });
    const parsed = EnrichmentPayloadSchema.parse(JSON.parse(extractJsonObject(raw)));
    const questions: EnrichmentQuestion[] = parsed.questions.map((q, idx) => {
      const correctAnswer = q.options.includes(q.correctAnswer)
        ? q.correctAnswer
        : q.options[0]!;
      return {
        id: `enrich-ai-${idx + 1}`,
        prompt: q.prompt.replace(/—/g, ', ').trim(),
        options: shuffleOptionsSafely(q.options),
        correctAnswer,
        hint: q.hint.replace(/—/g, ', ').trim(),
        explanation: q.explanation.replace(/—/g, ', ').trim(),
        levelLabel,
      };
    });
    return {
      title: parsed.title,
      questions,
      sourceMode: 'NINEROUTER',
    };
  } catch {
    return buildLocalEnrichmentQuestions({
      uiMode: params.uiMode,
      chapterTitle: params.chapterTitle,
      subChapterTitle: params.subChapterTitle,
      coreConceptsMd: params.coreConceptsMd,
    });
  }
}
