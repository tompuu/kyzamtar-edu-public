'use client';

import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'media' | 'surface' | 'correct' | 'retry';
type ButtonSize = 'default' | 'sm' | 'icon';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent-primary)] text-[#141413] border-[#141413] disabled:bg-[#E5E5E0] disabled:text-[#57534E] disabled:opacity-100',
  secondary: 'bg-[var(--accent-secondary)] text-[#141413] border-[#141413]',
  media: 'bg-[var(--accent-media)] text-[#141413] border-[#141413]',
  surface: 'bg-[var(--bg-card)] text-[var(--ink-primary)]',
  correct: 'bg-[var(--state-correct)] text-[#141413] border-[#141413]',
  retry: 'bg-[var(--state-retry)] text-[#141413] border-[#141413]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  default: '',
  sm: 'brutal-btn-sm',
  icon: 'brutal-btn-icon',
};

export interface BrutalButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function BrutalButton({
  variant = 'surface',
  size = 'default',
  className = '',
  type = 'button',
  onClick,
  ...props
}: BrutalButtonProps) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore browsers that block vibration without gesture policy.
      }
    }
    onClick?.(e);
  };

  return (
    <button
      type={type}
      className={`brutal-btn ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
      onClick={handleClick}
      {...props}
    />
  );
}
