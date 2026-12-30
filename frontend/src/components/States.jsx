import React from 'react';

// Loading state: card outline placeholders (UIUX.md).
export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`surface rounded-3xl p-6 ${className}`} aria-hidden="true">
      <div className="skeleton h-5 w-24" />
      <div className="skeleton mt-5 h-8 w-11/12" />
      <div className="skeleton mt-2.5 h-8 w-3/4" />
      {lines > 2 && <div className="skeleton mt-5 h-4 w-full" />}
      {lines > 3 && <div className="skeleton mt-2 h-4 w-5/6" />}
    </div>
  );
}

export function FullPageMessage({ icon, title, message, children, className = '' }) {
  return (
    <div className={`app-bg flex min-h-[100dvh] items-center justify-center px-4 py-10 ${className}`}>
      <div className="glass w-full max-w-md p-7 text-center">
        {icon && <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white/10">{icon}</div>}
        {title && <h1 className="font-display text-2xl leading-snug text-white">{title}</h1>}
        {message && <p className="mt-3 text-base text-text-soft">{message}</p>}
        {children && <div className="mt-6 flex flex-col gap-3">{children}</div>}
      </div>
    </div>
  );
}
