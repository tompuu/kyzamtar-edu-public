import React from 'react';

export function BrutalCard({
  children,
  className = '',
  flat = false,
}: {
  children: React.ReactNode;
  className?: string;
  flat?: boolean;
}) {
  return (
    <div className={`${flat ? 'brutal-card-flat' : 'brutal-card'} ${className}`}>
      {children}
    </div>
  );
}
