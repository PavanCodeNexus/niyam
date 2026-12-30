import React from 'react';

export default function Brand({ size = 'md', withName = true, className = '' }) {
  const dimensions = size === 'sm' ? 'h-9 w-9 text-[20px]' : 'h-11 w-11 text-[20px]';
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="Niyam">
      <span
        aria-hidden="true"
        className={`${dimensions} relative grid shrink-0 place-items-center rounded-2xl border border-white/25 bg-gradient-to-br from-[#B15A3C] to-[#3B1E16] font-display font-bold leading-none text-white shadow-[inset_0_1px_0_rgba(250,249,245,0.25)]`}
      >
        N
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#E7B36A]" />
      </span>
      {withName && <span className="font-display text-xl font-bold tracking-tight text-white">Niyam</span>}
    </span>
  );
}
