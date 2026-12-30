import { describe, expect, it } from 'vitest';
import { buildTutorSystemPrompt } from '@/lib/ai/personas';
import { sanitizeAntiJokiResponse } from '@/lib/ai/tutor';
import {
  buildFallbackMissionQuestions,
  MIN_QUESTIONS_PER_MISSION,
} from '@/lib/ai/mission-generator';
import { validateCompressedImageDataUrl } from '@/lib/ai/vision-extractor';
import { stripModelThinkingArtifacts } from '@/lib/ai/ninerouter';

describe('AI Personas & Anti-Joki Guardrails', () => {
  it('adapts system prompt tone between Farid (3 SD) and Satria (11 SMA IPS)', () => {
    const faridPrompt = buildTutorSystemPrompt({
      childName: 'Farid',
      slug: 'farid',
      gradeLabel: 'Kelas 3 SD',
      uiMode: 'JUNIOR',
      chapterTitle: 'Nilai Tempat Puluhan & Satuan',
      coreConceptsMd: '1 puluhan sama dengan 10 satuan.',
      weakConcepts: ['nilai tempat'],
      activeQuestion: {
        prompt: '2 puluhan dan 4 satuan menjadi angka berapa?',
        correctAnswer: '24',
        hintLevel1: 'Hitung 2 kelompok sepuluh dulu.',
      },
      attemptCount: 1,
    });

    expect(faridPrompt).toContain('Farid');
    expect(faridPrompt).toContain('kalimat pendek');
    expect(faridPrompt).toContain('DILARANG memberikan jawaban akhir');

    const satriaPrompt = buildTutorSystemPrompt({
      childName: 'Satria',
      slug: 'satria',
      gradeLabel: 'Kelas 11 SMA IPS',
      uiMode: 'SCHOLAR',
      chapterTitle: 'Indeks Harga & Inflasi',
      coreConceptsMd: 'Kenaikan BI-Rate menahan jumlah uang beredar.',
      weakConcepts: ['kebijakan moneter'],
      activeQuestion: {
        prompt: 'Mengapa kenaikan BI-Rate menahan laju inflasi?',
        correctAnswer: 'Suku bunga naik menurunkan kredit dan belanja.',
        hintLevel1: 'Bandingkan biaya kredit dengan bunga tabungan.',
      },
      attemptCount: 0,
    });

    expect(satriaPrompt).toContain('Sokratik');
    expect(satriaPrompt).toContain('Satria');
    expect(satriaPrompt).toContain('DILARANG memberikan jawaban akhir');
  });

  it('blocks direct answer leakage when the student has not solved the question yet', () => {
    const leaked = sanitizeAntiJokiResponse(
      'Jawaban yang benar adalah 24. Mudah kan!',
      {
        correctAnswer: '24',
        hintLevel1: 'Coba hitung 2 kelompok sepuluh dulu, lalu tambah 4.',
      },
      false
    );
    expect(leaked).not.toContain('adalah 24');
    expect(leaked).toContain('Coba hitung 2 kelompok sepuluh');

    const solvedReply = sanitizeAntiJokiResponse(
      'Betul, jawabannya adalah 24 karena 20 ditambah 4 sama dengan 24.',
      {
        correctAnswer: '24',
        hintLevel1: 'Coba hitung 2 kelompok sepuluh dulu.',
      },
      true
    );
    expect(solvedReply).toContain('24');
  });

  it('produces at least 10 valid unique fallback mission questions when 9Router is unavailable', () => {
    const fallback = buildFallbackMissionQuestions({
      uiMode: 'JUNIOR',
      chapterTitle: 'Wujud Zat & Perubahannya',
      coreConceptsMd:
        '- Padat menjadi cair disebut mencair.\n- Cair menjadi padat disebut membeku.\n- Cair menjadi gas disebut menguap.',
    });
    expect(fallback.length).toBeGreaterThanOrEqual(MIN_QUESTIONS_PER_MISSION);
    const prompts = new Set(fallback.map((q) => q.prompt));
    expect(prompts.size).toBe(fallback.length);
    const answerIndices = new Set<number>();
    for (const q of fallback) {
      expect(q.options).toContain(q.correctAnswer);
      answerIndices.add(q.options.indexOf(q.correctAnswer));
      expect(q.hintLevel1.length).toBeGreaterThan(5);
    }
    expect(answerIndices.size).toBeGreaterThanOrEqual(3);

    const shortfall = buildFallbackMissionQuestions({
      uiMode: 'JUNIOR',
      chapterTitle: 'Pecahan Sederhana',
      coreConceptsMd:
        '- Pecahan setengah berarti satu dibagi dua bagian sama besar.',
      count: 2,
      startIndex: 8,
    });
    expect(shortfall.length).toBe(2);
    expect(shortfall[0]!.prompt).toContain('9');
    expect(shortfall[1]!.prompt).toContain('10');
  });

  it('rejects oversized image payloads above 400 KB and accepts compact WebP data URLs', () => {
    const smallValid =
      'data:image/webp;base64,' + Buffer.alloc(1024, 1).toString('base64');
    expect(validateCompressedImageDataUrl(smallValid).ok).toBe(true);

    const tooLarge =
      'data:image/webp;base64,' + Buffer.alloc(450 * 1024, 1).toString('base64');
    const rejected = validateCompressedImageDataUrl(tooLarge);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.code).toBe('PAYLOAD_TOO_LARGE');
    }

    const wrongMime = 'data:text/html;base64,' + Buffer.from('<script>').toString('base64');
    expect(validateCompressedImageDataUrl(wrongMime).ok).toBe(false);
  });

  it('strips leaked <think> blocks and English chain-of-thought preambles from model replies', () => {
    expect(
      stripModelThinkingArtifacts(
        "<think>Let's analyze the student's message...</think>Bagus sekali Lutfi! Coba perhatikan kalimat sebelumnya ya."
      )
    ).toBe('Bagus sekali Lutfi! Coba perhatikan kalimat sebelumnya ya.');

    expect(
      stripModelThinkingArtifacts(
        "Here's a thinking process:\n1. **Analyze User Input:**\n- User says: \"Saya sudah paham\""
      )
    ).toBe('');
  });
});
