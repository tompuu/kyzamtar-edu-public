import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TTS_STYLE,
  DEFAULT_TTS_VOICE,
  detectSpeechLanguage,
  escapeSsmlText,
  prepareSpeechPlainText,
  resolveSynthesisVoiceForText,
  resolveTtsSelection,
} from '@/lib/tts/voices';
import {
  getCurrentMonthUsageKey,
  isWithinGoogleTtsQuota,
  mapEdgeVoiceToGoogleCandidates,
} from '@/lib/tts/google-tts';

describe('TTS Voice, Style & SSML Helpers', () => {
  it('resolves allowed Indonesian neural voices and prosody styles safely', () => {
    const defaultSel = resolveTtsSelection(undefined, undefined);
    expect(defaultSel.voice).toBe(DEFAULT_TTS_VOICE);
    expect(defaultSel.style).toBe(DEFAULT_TTS_STYLE);
    expect(defaultSel.voiceOption.supportsServerProsody).toBe(true);

    const ardiSlow = resolveTtsSelection('id-ID-ArdiNeural', 'pelan');
    expect(ardiSlow.voice).toBe('id-ID-ArdiNeural');
    expect(ardiSlow.style).toBe('pelan');
    expect(ardiSlow.voiceOption.supportsServerProsody).toBe(false);
    expect(ardiSlow.prosody.playbackRate).toBe(0.82);

    const invalid = resolveTtsSelection('en-US-Robot', 'marah');
    expect(invalid.voice).toBe(DEFAULT_TTS_VOICE);
    expect(invalid.style).toBe(DEFAULT_TTS_STYLE);
  });

  it('formats markdown breaks and Indonesian abbreviations cleanly for natural speech', () => {
    const input = 'Lihat **hlm. 12** no. 3:\n- Hitung A & B\n- Catat hasilnya dll.';
    const cleaned = prepareSpeechPlainText(input);
    expect(cleaned).toBe(
      'Lihat halaman 12 nomor 3: Hitung A dan B. Catat hasilnya dan lain-lain'
    );
  });

  it('escapes XML special characters before SSML interpolation', () => {
    expect(escapeSsmlText('A & B "oke"')).toBe('A &amp; B &quot;oke&quot;');
  });

  it('strips emojis so TTS does not read emoji descriptions aloud', () => {
    const cleaned = prepareSpeechPlainText('Hebat sekali! 🌟🎉 Ayo lanjut 💪');
    expect(cleaned).toBe('Hebat sekali! Ayo lanjut');
  });

  it('detects English questions and selects matching-gender English neural voice', () => {
    const enText = 'How much is this expensive pencil case in the market?';
    expect(detectSpeechLanguage(enText)).toBe('en');
    expect(resolveSynthesisVoiceForText('id-ID-ArdiNeural', enText).voice).toBe(
      'en-US-GuyNeural'
    );
    expect(resolveSynthesisVoiceForText('id-ID-GadisNeural', enText).voice).toBe(
      'en-US-AriaNeural'
    );
    expect(resolveTtsSelection('gemini-puck', 'ramah').voice).toBe(
      'gemini-kore'
    );
    expect(resolveSynthesisVoiceForText('gemini-kore', 'Berapa harga buku tulis ini?').voice).toBe(
      'id-ID-GadisNeural'
    );
    expect(detectSpeechLanguage('Berapa harga buku tulis ini?')).toBe('id');
  });

  it('enforces Google Cloud TTS monthly quota and maps voices by language/gender', () => {
    expect(isWithinGoogleTtsQuota(799_900, 100, 800_000)).toBe(true);
    expect(isWithinGoogleTtsQuota(799_950, 100, 800_000)).toBe(false);
    expect(getCurrentMonthUsageKey(new Date('2026-12-26T10:00:00Z'))).toBe(
      'google_tts_chars_2026_12'
    );
    expect(mapEdgeVoiceToGoogleCandidates('id-ID-ArdiNeural', 'id').languageCode).toBe(
      'id-ID'
    );
    expect(
      mapEdgeVoiceToGoogleCandidates('id-ID-GadisNeural', 'en').candidates[0]
    ).toBe('en-US-Chirp3-HD-Aoede');
  });
});
