import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SafeYouTubePlayer } from '@/components/media/SafeYouTubePlayer';
import {
  TtsVoiceSettingsBar,
  VoiceInputButton,
} from '@/components/media/VoiceControls';
import { ThemeContainer } from '@/components/brutal/ThemeContainer';

describe('Adaptive Neo-Brutalism & Safe YouTube Components', () => {
  it('renders a distraction-free youtube-nocookie iframe only for valid URLs', () => {
    render(
      <SafeYouTubePlayer
        title="Video Nilai Tempat Kelas 2"
        url="https://youtu.be/M7lc1UVf-VE"
      />
    );
    const iframe = screen.getByTitle('Video Nilai Tempat Kelas 2');
    expect(iframe).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0&modestbranding=1&playsinline=1'
    );
  });

  it('shows a safe blocked message instead of embedding Shorts or invalid URLs', () => {
    render(
      <SafeYouTubePlayer
        title="Video Shorts Tidak Diizinkan"
        url="https://www.youtube.com/shorts/abc12345678"
      />
    );
    expect(screen.queryByTitle('Video Shorts Tidak Diizinkan')).not.toBeInTheDocument();
    expect(screen.getByText(/Video ini diblokir/i)).toBeInTheDocument();
  });

  it('applies correct data-theme attribute for junior, scholar-light, and scholar-dark', () => {
    const { container, rerender } = render(
      <ThemeContainer theme="junior">Konten</ThemeContainer>
    );
    expect(container.firstElementChild).toHaveAttribute('data-theme', 'junior');

    rerender(<ThemeContainer theme="scholar-dark">Konten</ThemeContainer>);
    expect(container.firstElementChild).toHaveAttribute('data-theme', 'scholar-dark');
  });

  it('allows selecting and persisting TTS voice and reading style', () => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
        clear: () => store.clear(),
      },
    });
    render(<TtsVoiceSettingsBar />);

    const voiceSelect = screen.getByLabelText('Pilihan Suara') as HTMLSelectElement;
    const styleSelect = screen.getByLabelText('Gaya Baca') as HTMLSelectElement;

    expect(voiceSelect.value).toBe('id-ID-GadisNeural');
    expect(styleSelect.value).toBe('ramah');

    fireEvent.change(voiceSelect, { target: { value: 'id-ID-ArdiNeural' } });
    fireEvent.change(styleSelect, { target: { value: 'pelan' } });

    expect(voiceSelect.value).toBe('id-ID-ArdiNeural');
    expect(styleSelect.value).toBe('pelan');
    expect(window.localStorage.getItem('kyzamtar_tts_pref')).toContain(
      'id-ID-ArdiNeural'
    );
  });

  it('plays /api/tts synchronously via Audio without falling back to robotic speechSynthesis', async () => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
        clear: () => store.clear(),
      },
    });

    const speechSpeakSpy = vi.fn();
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        cancel: vi.fn(),
        speak: speechSpeakSpy,
        getVoices: () => [],
      },
    });

    const createdAudioInstances: Array<{
      src: string;
      playbackRate: number;
      preservesPitch: boolean;
      onended: (() => void) | null;
      play: ReturnType<typeof vi.fn>;
    }> = [];

    class MockAudio {
      src = '';
      preload = '';
      defaultPlaybackRate = 1;
      playbackRate = 1;
      preservesPitch = false;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onloadedmetadata: (() => void) | null = null;
      onplay: (() => void) | null = null;
      pause = vi.fn();
      load = vi.fn(() => {
        // Simulate real browser behavior: load() resets playbackRate to 1.0
        this.playbackRate = 1;
      });
      removeAttribute = vi.fn();
      play = vi.fn(() => {
        this.onloadedmetadata?.();
        this.onplay?.();
        setTimeout(() => {
          this.onended?.();
        }, 0);
        return Promise.resolve();
      });

      constructor() {
        createdAudioInstances.push(this);
      }
    }

    vi.stubGlobal('Audio', MockAudio);

    try {
      render(<TtsVoiceSettingsBar />);
      fireEvent.change(screen.getByLabelText('Pilihan Suara'), {
        target: { value: 'id-ID-ArdiNeural' },
      });
      fireEvent.change(screen.getByLabelText('Gaya Baca'), {
        target: { value: 'pelan' },
      });

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Tes Suara' }));
      });

      await waitFor(() => {
        expect(screen.getByText('Aktif: Edge Neural 96kbps')).toBeInTheDocument();
      });

      const audio = createdAudioInstances[0];
      expect(audio).toBeDefined();
      expect(audio.play).toHaveBeenCalledTimes(1);
      expect(audio.src).toContain('/api/tts?voice=id-ID-ArdiNeural&style=pelan');
      expect(audio.preservesPitch).toBe(true);
      expect(audio.playbackRate).toBe(0.82);
      expect(speechSpeakSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('shows HTTPS warning when VoiceInputButton is used on insecure HTTP IP', async () => {
    const prevSecure = window.isSecureContext;
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: false,
    });
    try {
      render(<VoiceInputButton onTranscript={vi.fn()} />);
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Tekan dan Bicara' }));
      });
      await waitFor(() => {
        expect(
          screen.getByText(/Mikrofon\/STT hanya aktif lewat HTTPS/i)
        ).toBeInTheDocument();
      });
    } finally {
      Object.defineProperty(window, 'isSecureContext', {
        configurable: true,
        value: prevSecure,
      });
    }
  });

  it('records audio via MediaRecorder and sends it to /api/stt on stop', async () => {
    const prevSecure = window.isSecureContext;
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: true,
    });

    const stopTrackSpy = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => ({
          getTracks: () => [{ stop: stopTrackSpy }],
        })),
      },
    });

    class MockMediaRecorder {
      static isTypeSupported = () => true;
      state: 'inactive' | 'recording' = 'inactive';
      mimeType = 'audio/webm';
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      onerror: (() => void) | null = null;
      start() {
        this.state = 'recording';
        this.ondataavailable?.({
          data: new Blob([new Uint8Array(512)], { type: 'audio/webm' }),
        });
      }
      stop() {
        this.state = 'inactive';
        this.onstop?.();
      }
    }

    vi.stubGlobal('MediaRecorder', MockMediaRecorder);
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true, text: 'Saya sudah paham materinya' }),
    }));
    vi.stubGlobal('fetch', fetchSpy);

    const onTranscript = vi.fn();
    try {
      render(<VoiceInputButton onTranscript={onTranscript} />);

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Tekan dan Bicara' }));
      });
      expect(
        screen.getByText(/Merekam\.\.\. Ketuk untuk kirim/i)
      ).toBeInTheDocument();

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Tekan dan Bicara' }));
      });

      await waitFor(() => {
        expect(onTranscript).toHaveBeenCalledWith('Saya sudah paham materinya');
      });
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/stt',
        expect.objectContaining({ method: 'POST' })
      );
      expect(stopTrackSpy).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
      Object.defineProperty(window, 'isSecureContext', {
        configurable: true,
        value: prevSecure,
      });
    }
  });
});
