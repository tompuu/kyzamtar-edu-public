import React from 'react';

export function BrutalProgress({
  current,
  total,
  label,
  showValue = false,
}: {
  current: number;
  total: number;
  label: string;
  showValue?: boolean;
}) {
  const safeTotal = Math.max(total, 1);
  const pct = Math.min(100, Math.round((current / safeTotal) * 100));

  return (
    <div className="flex w-full items-center gap-2" aria-label={label}>
      <div className="h-4 min-w-0 flex-1 overflow-hidden rounded-full border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)]">
        <div
          className="h-full bg-[var(--accent-primary)] transition-[width] duration-200"
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={current}
          aria-valuemin={0}
          aria-valuemax={safeTotal}
          aria-label={label}
        />
      </div>
      {showValue && (
        <span
          aria-hidden="true"
          className="shrink-0 rounded-full border-2 border-[var(--border-ink)] bg-[var(--bg-card)] px-2 py-0.5 text-xs font-extrabold tabular-nums text-[#141413]"
        >
          {current}/{total}
        </span>
      )}
    </div>
  );
}
