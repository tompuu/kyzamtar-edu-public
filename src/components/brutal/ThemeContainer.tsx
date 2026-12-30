import React from 'react';

export type BrutalTheme = 'junior' | 'scholar-light' | 'scholar-dark';

export function ThemeContainer({
  theme,
  className = '',
  children,
}: {
  theme: BrutalTheme;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div data-theme={theme} className={`brutal-shell ${className}`}>
      {children}
    </div>
  );
}
