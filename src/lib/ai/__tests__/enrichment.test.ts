import { describe, expect, it } from 'vitest';
import {
  buildLocalEnrichmentQuestions,
  buildReflectionSummary,
} from '@/lib/ai/enrichment';

describe('Reflection summary & optional enrichment generator', () => {
  it('summarizes first-try score and retry concept tags accurately', () => {
    const perfect = buildReflectionSummary({
      childName: 'Lutfi',
      uiMode: 'JUNIOR',
      topicTitle: 'A. Mengenal Gagasan Wirausaha',
      stats: [
        { prompt: 'Q1', conceptTag: 'Wirausaha', attemptsCount: 1, solved: true },
        { prompt: 'Q2', conceptTag: 'Wirausaha', attemptsCount: 1, solved: true },
      ],
    });
    expect(perfect.firstTryCount).toBe(2);
    expect(perfect.retryTags).toEqual([]);
    expect(perfect.greeting).toContain('Lutfi');

    const withRetries = buildReflectionSummary({
      childName: 'Satria',
      uiMode: 'SCHOLAR',
      topicTitle: 'B. Inflasi',
      stats: [
        { prompt: 'Q1', conceptTag: 'IHK', attemptsCount: 1, solved: true },
        { prompt: 'Q2', conceptTag: 'Inflasi Tarikan Permintaan', attemptsCount: 3, solved: true },
      ],
    });
    expect(withRetries.firstTryCount).toBe(1);
    expect(withRetries.retryTags).toEqual(['Inflasi Tarikan Permintaan']);
    expect(withRetries.reviewNote).toContain('Inflasi Tarikan Permintaan');
  });

  it('builds 5 unique optional enrichment questions with valid answers for both Junior and Scholar', () => {
    for (const uiMode of ['JUNIOR', 'SCHOLAR'] as const) {
      const res = buildLocalEnrichmentQuestions({
        uiMode,
        chapterTitle: 'Bab 3: Pengukuran Panjang dan Berat',
        subChapterTitle: 'B. Hubungan Antarsatuan Baku Panjang',
        coreConceptsMd:
          '- 1 meter sama dengan 100 sentimeter.\n- Satuan panjang baku membantu pengukuran lebih akurat.',
      });
      expect(res.questions.length).toBe(5);
      const prompts = new Set(res.questions.map((q) => q.prompt));
      expect(prompts.size).toBe(5);
      for (const q of res.questions) {
        expect(q.options.length).toBe(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(q.correctAnswer);
        expect(JSON.stringify(q)).not.toContain('—');
      }
    }
  });
});
