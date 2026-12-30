import React from 'react';
import { ShieldAlert, PlaySquare } from 'lucide-react';
import {
  buildEmbedUrlFromId,
  parseSafeYouTubeUrl,
} from '@/lib/youtube/safe-youtube';

export function SafeYouTubePlayer({
  title,
  url,
  youtubeId,
  allowShorts = false,
}: {
  title: string;
  url?: string;
  youtubeId?: string | null;
  allowShorts?: boolean;
}) {
  let embedUrl: string | null = null;
  let errorReason = '';

  if (youtubeId) {
    embedUrl = buildEmbedUrlFromId(youtubeId);
    if (!embedUrl) {
      errorReason = 'ID video YouTube tidak valid.';
    }
  } else if (url) {
    const parsed = parseSafeYouTubeUrl(url, { allowShorts });
    if (parsed.ok) {
      embedUrl = parsed.embedUrl;
    } else {
      errorReason = parsed.reason;
    }
  } else {
    errorReason = 'Tautan video belum tersedia.';
  }

  if (!embedUrl) {
    return (
      <div className="brutal-card-flat p-4 bg-[var(--state-retry)] text-[#141413]">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold text-sm">Video ini diblokir oleh filter fokus belajar</p>
            <p className="text-xs mt-1">{errorReason}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="brutal-card overflow-hidden">
      <div className="flex items-center gap-2 border-b-[var(--border-width)] border-[var(--border-ink)] bg-[var(--accent-media)] px-3 py-2 text-[#141413]">
        <PlaySquare className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="text-xs font-bold leading-snug">{title}</span>
      </div>
      <div className="relative w-full aspect-video bg-[#141413]">
        <iframe
          key={embedUrl}
          title={title}
          src={embedUrl}
          className="h-full w-full border-0"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </div>
  );
}
