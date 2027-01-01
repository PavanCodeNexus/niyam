import React from 'react';

export default function Brand({ size = 'md', withName = true, className = '' }) {
  const dimensions = size === 'sm' ? 'h-9 w-9 text-[20px]' : 'h-11 w-11 text-[20px]';
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="Niyam">
      <span
        aria-hidden="true"
        className={`${dimensions} grid shrink-0 place-items-center rounded-full bg-[#E6FF55] font-display font-extrabold leading-none text-[#121214]`}
      >
        N
      </span>
      {withName && <span className="font-display text-xl font-bold tracking-tight text-white">Niyam</span>}
    </span>
  );
}
