'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Volume2, Mic, Square, SlidersHorizontal } from 'lucide-react';
import { BrutalButton } from '@/components/brutal/BrutalButton';
import {
  TTS_PREF_EVENT,
  TTS_STYLES,
  TTS_VOICES,
  getSavedTtsPreference,
  prepareSpeechPlainText,
  resolveTtsSelection,
  saveTtsPreference,
  type TtsPreference,
  type TtsStyleId,
  type TtsVoiceId,
} from '@/lib/tts/voices';

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult:
    | ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export type TtsPlaybackSource = 'neural' | 'device' | 'stopped';

export interface SpeakOptions {
  voice?: TtsVoiceId;
  style?: TtsStyleId;
}

function pickBestIndonesianVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  const indonesian = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('id')
  );
  if (indonesian.length === 0) return null;

  const preferredOrder = [
    (v: SpeechSynthesisVoice) => /gadis|ardi|natural|neural/i.test(v.name),
    (v: SpeechSynthesisVoice) => /google bahasa indonesia/i.test(v.name),
    (v: SpeechSynthesisVoice) =>
      /damayanti/i.test(v.name) && /enhanced|premium/i.test(v.name),
    (v: SpeechSynthesisVoice) => /damayanti/i.test(v.name),
  ];

  for (const matcher of preferredOrder) {
    const found = indonesian.find(matcher);
    if (found) return found;
  }
  return indonesian[0] ?? null;
}

let sharedAudio: HTMLAudioElement | null = null;
let playbackToken = 0;
let activeSpeakerId: string | null = null;
let lastServerSyncAt = 0;
let inflightServerSync: Promise<TtsPreference | null> | null = null;
const speakerListeners = new Set<(currentId: string | null) => void>();

export function syncTtsPreferenceFromServer(
  force = false
): Promise<TtsPreference | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const now = Date.now();
  if (!force && lastServerSyncAt > 0 && now - lastServerSyncAt < 30_000) {
    return Promise.resolve(getSavedTtsPreference());
  }
  if (inflightServerSync) return inflightServerSync;

  inflightServerSync = fetch('/api/tts/settings')
    .then(async (res) => {
      if (!res.ok) return null;
      const json = (await res.json()) as { voice?: string; style?: string };
      if (!json.voice && !json.style) return null;
      lastServerSyncAt = Date.now();
      return saveTtsPreference({
        voice: json.voice as TtsVoiceId | undefined,
        style: json.style as TtsStyleId | undefined,
      });
    })
    .catch(() => null)
    .finally(() => {
      inflightServerSync = null;
    });

  return inflightServerSync;
}

function notifyActiveSpeaker(id: string | null) {
  activeSpeakerId = id;
  for (const listener of speakerListeners) {
    listener(id);
  }
}

export function stopIndonesianSpeech(): void {
  playbackToken += 1;
  notifyActiveSpeaker(null);

  if (sharedAudio) {
    sharedAudio.onended = null;
    sharedAudio.onerror = null;
    sharedAudio.onloadedmetadata = null;
    sharedAudio.onplay = null;
    sharedAudio.pause();
    sharedAudio.removeAttribute('src');
    sharedAudio.load();
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

async function fallbackDeviceSpeak(
  cleanText: string,
  myToken: number
): Promise<TtsPlaybackSource> {
  if (playbackToken !== myToken) return 'stopped';

  try {
    const cap = await import('@capacitor/core');
    if (cap.Capacitor.isNativePlatform()) {
      const { TextToSpeech } = await import(
        '@capacitor-community/text-to-speech'
      );
      if (playbackToken !== myToken) return 'stopped';
      await TextToSpeech.speak({
        text: cleanText,
        lang: 'id-ID',
        rate: 0.94,
        pitch: 1.03,
        volume: 1.0,
      });
      return playbackToken === myToken ? 'device' : 'stopped';
    }
  } catch {
    // Fallback cleanly to browser SpeechSynthesis.
  }

  if (
    playbackToken === myToken &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    await new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const bestVoice = pickBestIndonesianVoice();
      if (bestVoice) {
        utterance.voice = bestVoice;
        utterance.lang = bestVoice.lang;
      } else {
        utterance.lang = 'id-ID';
      }
      utterance.rate = 0.94;
      utterance.pitch = 1.03;
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    });
  }
  return playbackToken === myToken ? 'device' : 'stopped';
}

export async function speakIndonesianText(
  text: string,
  options?: SpeakOptions | TtsVoiceId
): Promise<TtsPlaybackSource> {
  const cleanText = prepareSpeechPlainText(text);
  if (!cleanText) return 'stopped';

  const saved = getSavedTtsPreference();
  const requestedVoice =
    typeof options === 'string' ? options : options?.voice ?? saved.voice;
  const requestedStyle =
    typeof options === 'string' ? saved.style : options?.style ?? saved.style;
  const { voice, style, voiceOption, prosody } = resolveTtsSelection(
    requestedVoice,
    requestedStyle
  );

  playbackToken += 1;
  const myToken = playbackToken;

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  // Primary: synchronous Audio.src + Audio.play() inside user-gesture stack so
  // iOS/macOS Safari and Android Capacitor WebView do not block playback.
  if (typeof window !== 'undefined') {
    const url = `/api/tts?voice=${encodeURIComponent(voice)}&style=${encodeURIComponent(style)}&text=${encodeURIComponent(cleanText)}`;

    try {
      if (!sharedAudio) {
        sharedAudio = new Audio();
        sharedAudio.preload = 'auto';
      }
      const audio = sharedAudio;
      audio.onended = null;
      audio.onerror = null;
      audio.onloadedmetadata = null;
      audio.onplay = null;
      audio.pause();

      const targetRate = voiceOption.supportsServerProsody
        ? 1.0
        : prosody.playbackRate;
      const applyPlaybackTuning = () => {
        audio.preservesPitch = true;
        audio.defaultPlaybackRate = targetRate;
        audio.playbackRate = targetRate;
      };

      audio.src = url;
      audio.load();
      // Set playbackRate AFTER load() and again on metadata/play because browsers
      // reset playbackRate to defaultPlaybackRate (1.0) during load().
      applyPlaybackTuning();
      audio.onloadedmetadata = applyPlaybackTuning;
      audio.onplay = applyPlaybackTuning;

      // Call play() synchronously before any await to keep mobile user gesture alive.
      const playAttempt = Promise.resolve(audio.play());

      const playedNeural = await new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          audio.onended = null;
          audio.onerror = null;
          audio.onloadedmetadata = null;
          audio.onplay = null;
          resolve(ok);
        };

        audio.onended = () => finish(true);
        audio.onerror = () => finish(false);

        playAttempt.catch((err: unknown) => {
          const isAbort =
            typeof err === 'object' &&
            err !== null &&
            'name' in err &&
            (err as { name?: string }).name === 'AbortError';
          if (isAbort || playbackToken !== myToken) {
            finish(true);
            return;
          }
          finish(false);
        });
      });

      if (playbackToken !== myToken) {
        return 'stopped';
      }
      if (playedNeural) {
        return 'neural';
      }
    } catch {
      // Fall through only on genuine audio load/network errors.
    }
  }

  return fallbackDeviceSpeak(cleanText, myToken);
}

export function SpeakButton({
  text,
  label = 'Putar Suara Guru',
  className = '',
  iconOnly = false,
  onSourceResult,
}: {
  text: string;
  label?: string;
  className?: string;
  iconOnly?: boolean;
  onSourceResult?: (source: TtsPlaybackSource) => void;
}) {
  const speakerId = useId();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    syncTtsPreferenceFromServer();
    const listener = (currentId: string | null) => {
      if (currentId !== speakerId) {
        setSpeaking(false);
      }
    };
    speakerListeners.add(listener);
    return () => {
      speakerListeners.delete(listener);
      if (activeSpeakerId === speakerId) {
        stopIndonesianSpeech();
      }
    };
  }, [speakerId]);

  const handleSpeak = async () => {
    if (speaking && activeSpeakerId === speakerId) {
      stopIndonesianSpeech();
      setSpeaking(false);
      return;
    }

    notifyActiveSpeaker(speakerId);
    setSpeaking(true);
    try {
      const source = await speakIndonesianText(text);
      onSourceResult?.(source);
    } finally {
      if (activeSpeakerId === speakerId) {
        notifyActiveSpeaker(null);
      }
      setSpeaking(false);
    }
  };

  return (
    <BrutalButton
      variant={speaking ? 'retry' : 'secondary'}
      size={iconOnly ? 'icon' : 'sm'}
      onClick={handleSpeak}
      className={iconOnly ? `shrink-0 ${className}` : `text-sm ${className}`}
      aria-label={speaking ? 'Hentikan suara guru' : label}
      aria-pressed={speaking}
      title={speaking ? 'Hentikan suara guru' : label}
    >
      {speaking ? (
        <Square className={iconOnly ? 'h-5 w-5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
      ) : (
        <Volume2 className={iconOnly ? 'h-5 w-5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
      )}
      {!iconOnly && <span>{speaking ? 'Hentikan Suara' : label}</span>}
    </BrutalButton>
  );
}

export function TtsVoiceSettingsBar({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const [pref, setPref] = useState<TtsPreference>(() => getSavedTtsPreference());
  const [lastSource, setLastSource] = useState<TtsPlaybackSource | null>(null);
  const [syncMsg, setSyncMsg] = useState('');
  const voiceSelectId = useId();
  const styleSelectId = useId();

  useEffect(() => {
    setPref(getSavedTtsPreference());
    syncTtsPreferenceFromServer(true).then((synced) => {
      if (synced) setPref(synced);
    });
    const onPrefChanged = (event: Event) => {
      const custom = event as CustomEvent<TtsPreference>;
      if (custom.detail) {
        setPref(custom.detail);
      } else {
        setPref(getSavedTtsPreference());
      }
    };
    window.addEventListener(TTS_PREF_EVENT, onPrefChanged);
    return () => window.removeEventListener(TTS_PREF_EVENT, onPrefChanged);
  }, []);

  const persistServerPreference = async (next: TtsPreference) => {
    setSyncMsg('Menyimpan ke semua perangkat...');
    try {
      const res = await fetch('/api/tts/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      if (res.ok) {
        lastServerSyncAt = Date.now();
        setSyncMsg('Tersinkron ke semua HP');
      } else {
        setSyncMsg('Tersimpan lokal (butuh PIN orang tua untuk sinkron)');
      }
    } catch {
      setSyncMsg('Tersimpan lokal sementara');
    }
  };

  const updateVoice = (voice: TtsVoiceId) => {
    const next = saveTtsPreference({ voice });
    setPref(next);
    void persistServerPreference(next);
  };

  const updateStyle = (style: TtsStyleId) => {
    const next = saveTtsPreference({ style });
    setPref(next);
    void persistServerPreference(next);
  };

  const sampleText =
    'Halo, hari ini kita belajar bersama dengan suara guru yang jelas, ramah, dan mudah dipahami.';

  return (
    <div
      className={`rounded-[12px] border-2 border-[#141413] bg-[var(--bg-subtle)] p-3 text-[var(--ink-primary)] ${className}`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Suara & Gaya Baca Guru (Neural 96kbps)</span>
        </span>
        {syncMsg && (
          <span className="text-[11px] font-bold text-[var(--ink-muted)]" role="status">
            {syncMsg}
          </span>
        )}
        {lastSource && lastSource !== 'stopped' && (
          <span
            role="status"
            className={`rounded-full border border-[#141413] px-2 py-0.5 text-[11px] font-bold text-[#141413] ${
              lastSource === 'neural'
                ? 'bg-[var(--state-correct)]'
                : 'bg-[var(--accent-secondary)]'
            }`}
          >
            {lastSource === 'neural'
              ? 'Aktif: Edge Neural 96kbps'
              : 'Mode Offline: Suara Perangkat'}
          </span>
        )}
      </div>

      <div
        className={`grid gap-2 ${
          compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'
        }`}
      >
        <div>
          <label
            htmlFor={voiceSelectId}
            className="mb-1 block text-[11px] font-bold text-[var(--ink-muted)]"
          >
            Pilihan Suara
          </label>
          <select
            id={voiceSelectId}
            value={pref.voice}
            onChange={(e) => updateVoice(e.target.value as TtsVoiceId)}
            className="min-h-[44px] w-full rounded-[8px] border-2 border-[#141413] bg-[var(--bg-card)] px-2.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
          >
            {TTS_VOICES.map((voice) => (
              <option key={voice.id} value={voice.id}>
                {compact ? voice.shortLabel : `${voice.label} - ${voice.description}`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={styleSelectId}
            className="mb-1 block text-[11px] font-bold text-[var(--ink-muted)]"
          >
            Gaya Baca
          </label>
          <select
            id={styleSelectId}
            value={pref.style}
            onChange={(e) => updateStyle(e.target.value as TtsStyleId)}
            className="min-h-[44px] w-full rounded-[8px] border-2 border-[#141413] bg-[var(--bg-card)] px-2.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
          >
            {TTS_STYLES.map((style) => (
              <option key={style.id} value={style.id}>
                {compact ? style.label : `${style.label} - ${style.description}`}
              </option>
            ))}
          </select>
        </div>

        {!compact && (
          <div className="flex items-end">
            <SpeakButton
              text={sampleText}
              label="Tes Suara"
              className="w-full"
              onSourceResult={(source) => setLastSource(source)}
            />
          </div>
        )}
      </div>

      {compact && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <SpeakButton
            text={sampleText}
            label="Tes Suara"
            className="py-1.5 text-xs"
            onSourceResult={(source) => setLastSource(source)}
          />
          <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
            Tersimpan otomatis
          </span>
        </div>
      )}
    </div>
  );
}

export function VoiceInputButton({
  onTranscript,
  label = 'Tekan dan Bicara',
  className = '',
  compact = false,
}: {
  onTranscript: (text: string) => void;
  label?: string;
  className?: string;
  compact?: boolean;
}) {
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const nativeActiveRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const maxRecordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const releaseMediaResources = () => {
    if (maxRecordTimerRef.current) {
      clearTimeout(maxRecordTimerRef.current);
      maxRecordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      releaseMediaResources();
      if (mediaRecorderRef.current?.state === 'recording') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore unmount stop errors.
        }
      }
    };
  }, []);

  const handleStopVoice = async () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        releaseMediaResources();
        setListening(false);
      }
      return;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors.
      }
      recognitionRef.current = null;
    }
    if (nativeActiveRef.current) {
      nativeActiveRef.current = false;
      try {
        const { SpeechRecognition } = await import(
          '@capacitor-community/speech-recognition'
        );
        await SpeechRecognition.stop();
      } catch {
        // Ignore native stop errors.
      }
    }
    setListening(false);
  };

  const handleStartVoice = async () => {
    if (transcribing) return;
    if (listening) {
      await handleStopVoice();
      return;
    }

    setVoiceNote('');
    setListening(true);

    let isNative = false;
    try {
      const cap = await import('@capacitor/core');
      isNative = cap.Capacitor.isNativePlatform();
    } catch {
      isNative = false;
    }

    if (isNative) {
      try {
        const { SpeechRecognition } = await import(
          '@capacitor-community/speech-recognition'
        );
        const avail = await SpeechRecognition.available();
        if (!avail.available) {
          setVoiceNote(
            'Layanan pengenalan suara Google tidak tersedia di HP ini. Silakan ketik jawaban.'
          );
          setListening(false);
          return;
        }

        const perm = await SpeechRecognition.requestPermissions();
        if (perm.speechRecognition !== 'granted') {
          setVoiceNote('Izin mikrofon belum diberikan di pengaturan HP Android.');
          setListening(false);
          return;
        }

        nativeActiveRef.current = true;
        let matches: string[] | undefined;
        try {
          const res = await SpeechRecognition.start({
            language: 'id-ID',
            maxResults: 1,
            prompt: 'Ucapkan jawaban atau pertanyaanmu',
            partialResults: false,
            popup: true,
          });
          matches = res.matches;
        } catch (popupErr) {
          const msg = String(popupErr ?? '');
          if (/activity|intent|not found/i.test(msg)) {
            const inlineRes = await SpeechRecognition.start({
              language: 'id-ID',
              maxResults: 1,
              partialResults: false,
              popup: false,
            });
            matches = inlineRes.matches;
          } else {
            throw popupErr;
          }
        } finally {
          nativeActiveRef.current = false;
        }

        const spoken =
          (Array.isArray(matches)
            ? matches.map((m) => String(m ?? '').trim()).find(Boolean)
            : '') ?? '';
        if (spoken) {
          onTranscript(spoken);
        } else {
          setVoiceNote(
            'Suara belum tertangkap ke aplikasi. Coba ulangi atau pastikan pop-up suara selesai menutup otomatis.'
          );
        }
      } catch (err) {
        const msg = String(err ?? '');
        if (msg === '0' || /cancel/i.test(msg)) {
          setVoiceNote(
            'Pop-up suara ditutup sebelum selesai. Tekan tombol lagi dan tunggu pop-up menutup otomatis.'
          );
        } else if (/no match|no speech/i.test(msg)) {
          setVoiceNote('Suara tidak terdengar jelas. Coba ulangi.');
        } else if (/permission/i.test(msg)) {
          setVoiceNote('Izin mikrofon ditolak. Aktifkan izin mikrofon di HP.');
        } else {
          setVoiceNote('Input suara HP sedang bermasalah. Silakan ketik jawabanmu.');
        }
      } finally {
        nativeActiveRef.current = false;
        setListening(false);
      }
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setVoiceNote(
        'Mikrofon/STT hanya aktif lewat HTTPS (https://edu.example.com) atau APK Android.'
      );
      setListening(false);
      return;
    }

    // Primary Web STT: standard MediaRecorder + /api/stt (works in Chrome, Safari, Brave, Firefox, Android WebView).
    if (
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== 'undefined'
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const preferredMimes = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/ogg',
        ];
        const mimeType =
          preferredMimes.find(
            (m) =>
              typeof MediaRecorder.isTypeSupported === 'function' &&
              MediaRecorder.isTypeSupported(m)
          ) ?? '';

        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        const chunks: BlobPart[] = [];

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            chunks.push(event.data);
          }
        };

        recorder.onerror = () => {
          releaseMediaResources();
          mediaRecorderRef.current = null;
          setListening(false);
          setTranscribing(false);
          setVoiceNote('Perekaman mikrofon gagal. Coba ulangi.');
        };

        recorder.onstop = async () => {
          const recordedType = recorder.mimeType || mimeType || 'audio/webm';
          releaseMediaResources();
          mediaRecorderRef.current = null;
          setListening(false);

          const blob = new Blob(chunks, { type: recordedType });
          if (blob.size < 256) {
            setVoiceNote('Rekaman terlalu singkat. Tekan lalu bicara sedikit lebih lama.');
            return;
          }

          setTranscribing(true);
          try {
            const fd = new FormData();
            fd.append('audio', blob, 'voice.webm');
            const res = await fetch('/api/stt', {
              method: 'POST',
              body: fd,
            });
            const json = (await res.json()) as { text?: string; error?: string };
            if (!res.ok || !json.text?.trim()) {
              setVoiceNote(
                json.error || 'Suara belum tertangkap jelas. Coba ulangi.'
              );
              return;
            }
            onTranscript(json.text.trim());
          } catch {
            setVoiceNote('Gagal mengirim rekaman suara. Cek koneksi internet.');
          } finally {
            setTranscribing(false);
          }
        };

        recorder.start();
        maxRecordTimerRef.current = setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }, 20_000);
        return;
      } catch (err) {
        releaseMediaResources();
        mediaRecorderRef.current = null;
        setListening(false);
        const errName =
          typeof err === 'object' && err !== null && 'name' in err
            ? String((err as { name?: string }).name)
            : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setVoiceNote(
            'Izin mikrofon ditolak browser. Klik ikon gembok di address bar lalu izinkan Mikrofon.'
          );
          return;
        }
        if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setVoiceNote('Mikrofon tidak terdeteksi di perangkat ini.');
          return;
        }
        // Only fall through to Web Speech API if MediaRecorder initialization itself failed unexpectedly.
        setListening(true);
      }
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const RecognitionCtor = w.SpeechRecognition ?? w.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setVoiceNote('Browser ini belum mendukung STT suara. Silakan ketik jawabanmu.');
      setListening(false);
      return;
    }

    try {
      const rec = new RecognitionCtor();
      recognitionRef.current = rec;
      rec.lang = 'id-ID';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript?.trim();
        if (spoken) onTranscript(spoken);
      };
      rec.onerror = (event) => {
        const code = event?.error ?? '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceNote(
            'Izin mikrofon ditolak browser. Buka lewat HTTPS dan izinkan mikrofon.'
          );
        } else if (code === 'no-speech') {
          setVoiceNote('Suara tidak terdengar. Coba bicara lebih dekat.');
        } else if (code === 'audio-capture') {
          setVoiceNote('Mikrofon tidak terdeteksi atau sedang dipakai aplikasi lain.');
        } else if (code === 'network') {
          setVoiceNote('Layanan suara browser butuh koneksi internet.');
        } else {
          setVoiceNote('Suara belum tertangkap jelas. Coba ulangi.');
        }
        recognitionRef.current = null;
        setListening(false);
      };
      rec.onend = () => {
        recognitionRef.current = null;
        setListening(false);
      };
      rec.start();
    } catch {
      recognitionRef.current = null;
      setVoiceNote('Mikrofon tidak dapat dibuka.');
      setListening(false);
    }
  };

  if (compact) {
    return (
      <div className="shrink-0">
        <BrutalButton
          type="button"
          size="icon"
          variant={listening ? 'retry' : 'surface'}
          onClick={handleStartVoice}
          disabled={transcribing}
          className={className}
          aria-label={
            transcribing
              ? 'Mengubah suara jadi teks'
              : listening
                ? 'Hentikan rekaman dan kirim'
                : label
          }
          title={
            transcribing
              ? 'Mengubah suara jadi teks...'
              : listening
                ? 'Merekam... Ketuk untuk kirim'
                : label
          }
        >
          {listening ? (
            <Square className="h-5 w-5 shrink-0" aria-hidden="true" />
          ) : (
            <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
          )}
        </BrutalButton>
        {voiceNote && (
          <p
            className="mt-1 max-w-[200px] rounded-[8px] border border-[#141413] bg-[var(--bg-subtle)] px-2 py-1 text-[10px] font-bold text-[var(--ink-primary)]"
            role="status"
          >
            {voiceNote}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="w-full">
      <BrutalButton
        variant={listening ? 'retry' : 'primary'}
        onClick={handleStartVoice}
        disabled={transcribing}
        className={`w-full ${className}`}
        aria-label={label}
      >
        {listening ? (
          <Square className="h-5 w-5 shrink-0" aria-hidden="true" />
        ) : (
          <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
        )}
        <span>
          {transcribing
            ? 'Mengubah suara jadi teks...'
            : listening
              ? 'Merekam... Ketuk untuk kirim'
              : label}
        </span>
      </BrutalButton>
      {voiceNote && (
        <p
          className="mt-2 rounded-[10px] border-2 border-[#141413] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold text-[var(--ink-primary)]"
          role="status"
        >
          {voiceNote}
        </p>
      )}
    </div>
  );
}
