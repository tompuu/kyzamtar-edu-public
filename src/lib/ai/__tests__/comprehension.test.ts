import { describe, expect, it } from 'vitest';
import {
  buildInitialObservationGreeting,
  evaluateLocalComprehensionTurn,
  parseReadyMarker,
} from '@/lib/ai/comprehension';

describe('Mandatory comprehension observation gate', () => {
  it('strips [SIAP_LATIHAN] marker and detects readiness from AI replies', () => {
    const ready = parseReadyMarker(
      'Penjelasanmu tepat sekali! Sekarang kita mulai latihan ya. [SIAP_LATIHAN]'
    );
    expect(ready.readyForQuiz).toBe(true);
    expect(ready.cleanedReply).not.toContain('[SIAP_LATIHAN]');

    const notReady = parseReadyMarker('Bagian mana yang masih bikin bingung?');
    expect(notReady.readyForQuiz).toBe(false);
  });

  it('never unlocks the quiz on the very first click even if student says already understood', () => {
    const res = evaluateLocalComprehensionTurn({
      childName: 'Lutfi',
      uiMode: 'JUNIOR',
      chapterTitle: 'Bab 4: Belajar Berwirausaha',
      subChapterTitle: 'A. Mengenal Gagasan Wirausaha',
      coreConceptsMd: '- Wirausaha dimulai dari melihat kebutuhan di sekitar kita.',
      userMessage: 'Saya sudah paham materi ini.',
      stage: 'INITIAL',
    });
    expect(res.readyForQuiz).toBe(false);
    expect(res.nextStage).toBe('VERIFY');
  });

  it('guides confused students through clarification before verifying readiness', () => {
    const clarify = evaluateLocalComprehensionTurn({
      childName: 'Farid',
      uiMode: 'JUNIOR',
      chapterTitle: 'Bab 3: Pengukuran Panjang dan Berat',
      subChapterTitle: 'B. Hubungan Antarsatuan Baku Panjang',
      coreConceptsMd: '- 1 meter sama dengan 100 sentimeter.\n- Penggaris mengukur dalam cm.',
      userMessage: 'Saya belum paham, tolong jelaskan lagi.',
      stage: 'INITIAL',
    });
    expect(clarify.readyForQuiz).toBe(false);
    expect(clarify.nextStage).toBe('CLARIFY');

    const example = evaluateLocalComprehensionTurn({
      childName: 'Farid',
      uiMode: 'JUNIOR',
      chapterTitle: 'Bab 3: Pengukuran Panjang dan Berat',
      subChapterTitle: 'B. Hubungan Antarsatuan Baku Panjang',
      coreConceptsMd: '- 1 meter sama dengan 100 sentimeter.\n- Penggaris mengukur dalam cm.',
      userMessage: 'Tolong jelaskan pakai contoh sehari-hari.',
      stage: 'CLARIFY',
    });
    expect(example.readyForQuiz).toBe(false);
    expect(example.nextStage).toBe('VERIFY');

    const unlock = evaluateLocalComprehensionTurn({
      childName: 'Farid',
      uiMode: 'JUNIOR',
      chapterTitle: 'Bab 3: Pengukuran Panjang dan Berat',
      subChapterTitle: 'B. Hubungan Antarsatuan Baku Panjang',
      coreConceptsMd: '- 1 meter sama dengan 100 sentimeter.\n- Penggaris mengukur dalam cm.',
      userMessage: '1 meter itu sama dengan 100 sentimeter.',
      stage: 'VERIFY',
    });
    expect(unlock.readyForQuiz).toBe(true);
  });

  it('adapts opening greeting tone between Junior and Scholar', () => {
    const junior = buildInitialObservationGreeting({
      childName: 'Lutfi',
      uiMode: 'JUNIOR',
      topicTitle: 'A. Mengenal Gagasan Wirausaha',
    });
    const scholar = buildInitialObservationGreeting({
      childName: 'Satria',
      uiMode: 'SCHOLAR',
      topicTitle: 'B. Inflasi',
    });
    expect(junior).toContain('Lutfi');
    expect(scholar).toContain('seberapa mantap');
  });
});
