'use client';

import { ExternalLink, BookOpen, Gamepad2, FlaskConical } from 'lucide-react';
import { BrutalCard } from '@/components/brutal/BrutalCard';
import { isSafeOfficialUrl } from '@/lib/security/safe-urls';
import type { MaterialSourceDTO, SubChapterModuleDTO } from '@/lib/types';

function getBadgeMeta(title: string, url: string) {
  if (/buku siswa|bukuteks/i.test(title) || url.includes('static-sc.cloudapp.web.id')) {
    return { label: 'Buku Siswa PDF', Icon: BookOpen };
  }
  if (/gim edukasi/i.test(title)) {
    return { label: 'Gim Edukasi', Icon: Gamepad2 };
  }
  if (/lab maya|interaktif/i.test(title)) {
    return { label: 'Interaktif', Icon: FlaskConical };
  }
  return { label: 'Modul Resmi', Icon: BookOpen };
}

export function RuangMuridResources({
  materials,
  subChapterModules,
  compact = false,
}: {
  materials: MaterialSourceDTO[];
  subChapterModules?: SubChapterModuleDTO[];
  compact?: boolean;
}) {
  const normalizedSub = (subChapterModules ?? [])
    .filter((m) => isSafeOfficialUrl(m.url))
    .map((m, idx) => ({
      id: `sub-${idx}-${m.url}`,
      title: m.title,
      typeLabel: m.type,
      url: m.url,
    }));

  const normalizedChapter = materials
    .filter((m) => m.type === 'KEMENDIKBUD' && isSafeOfficialUrl(m.sourceRef))
    .map((m) => ({
      id: m.id,
      title: m.title.replace(/^\[Ruang Murid\s*-\s*[^\]]+\]\s*/i, '').trim(),
      typeLabel: m.title,
      url: m.sourceRef!,
    }));

  const officialLinks =
    normalizedSub.length > 0
      ? [
          ...normalizedSub,
          ...normalizedChapter.filter(
            (ch) =>
              ch.url.includes('static-sc.cloudapp.web.id') &&
              !normalizedSub.some((sub) => sub.url === ch.url)
          ),
        ]
      : normalizedChapter;

  if (officialLinks.length === 0) return null;

  return (
    <BrutalCard
      flat
      className={compact ? 'p-3.5' : 'p-4'}
      aria-label="Sumber belajar resmi Kemendikdasmen"
    >
      <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
        Materi Resmi & Buku Siswa Kemendikdasmen
      </p>
      <div className="flex flex-wrap gap-2">
        {officialLinks.map((item) => {
          const { label, Icon } = getBadgeMeta(item.typeLabel, item.url);
          return (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-[10px] border-2 border-[#141413] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--ink-primary)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] sm:inline-flex sm:w-auto"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate sm:max-w-[230px] sm:flex-initial">
                {item.title}
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-[6px] border border-[#141413] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-bold">
                {label}
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
            </a>
          );
        })}
      </div>
    </BrutalCard>
  );
}
