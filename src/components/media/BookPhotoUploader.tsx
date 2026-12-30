'use client';

import React, { useRef, useState } from 'react';
import { Camera, UploadCloud } from 'lucide-react';
import { BrutalButton } from '@/components/brutal/BrutalButton';
import type { ChildSlug } from '@/lib/curriculum/seed-data';

async function compressImageToWebp(file: File): Promise<string> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca gambar.'));
      el.src = bitmapUrl;
    });

    const maxWidth = 1024;
    const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
    const width = Math.round(img.width * scale);
    const height = Math.round(img.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia.');
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.72;
    let dataUrl = canvas.toDataURL('image/webp', quality);
    // Keep payload comfortably under 250 KB for low-RAM VPS handling.
    while (dataUrl.length > 320_000 && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/webp', quality);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function BookPhotoUploader({
  childSlug,
  mode,
  chapterId,
  buttonLabel = 'Foto Soal / Buku',
  onExtracted,
}: {
  childSlug: ChildSlug;
  mode: 'homework-chat' | 'chapter-material';
  chapterId?: string;
  buttonLabel?: string;
  onExtracted: (extractedText: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('Mengompres foto di perangkat...');
    setBusy(true);

    try {
      const dataUrl = await compressImageToWebp(file);
      const approxKb = Math.round((dataUrl.length * 0.75) / 1024);
      setStatusMsg(`Mengirim foto (${approxKb} KB) ke Guru AI...`);

      const res = await fetch('/api/materials/photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          childSlug,
          mode,
          chapterId,
          title: title.trim() || undefined,
          imageDataUrl: dataUrl,
        }),
      });
      const json = (await res.json()) as {
        extractedText?: string;
        error?: string;
      };

      if (!res.ok || !json.extractedText) {
        setErrorMsg(json.error || 'Gagal membaca foto.');
        setStatusMsg('');
        return;
      }

      setStatusMsg('Foto berhasil dibaca dan gambar mentah tidak disimpan di server.');
      setTitle('');
      onExtracted(json.extractedText);
    } catch {
      setErrorMsg('Gagal memproses foto. Silakan coba ambil ulang.');
      setStatusMsg('');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3">
      {mode === 'chapter-material' && (
        <div>
          <label
            htmlFor="photo-material-title"
            className="block text-xs font-bold mb-1"
          >
            Judul Catatan / Halaman LKS (opsional)
          </label>
          <input
            id="photo-material-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Misal: LKS Ekonomi Halaman 42"
            className="w-full rounded-[var(--radius-btn)] border-[var(--border-width)] border-[var(--border-ink)] bg-[var(--bg-card)] px-3 py-2 text-sm"
          />
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        aria-label={buttonLabel}
      />

      <BrutalButton
        variant="media"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="w-full"
      >
        {busy ? (
          <UploadCloud className="h-5 w-5 shrink-0" aria-hidden="true" />
        ) : (
          <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
        )}
        <span>{busy ? 'Membaca foto...' : buttonLabel}</span>
      </BrutalButton>

      {statusMsg && (
        <p className="text-xs font-semibold text-[var(--ink-muted)]" role="status">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p
          className="rounded-[var(--radius-btn)] border-2 border-[#141413] bg-[var(--state-retry)] px-3 py-2 text-xs font-bold text-[#141413]"
          role="alert"
        >
          {errorMsg}
        </p>
      )}
    </div>
  );
}
