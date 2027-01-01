import React from 'react';
import { WifiOff } from 'lucide-react';

export default function OfflineBanner({ message }) {
  return (
    <div
      role="status"
      className="mb-4 flex items-center gap-2 rounded-2xl border border-[#FFC857]/45 bg-[#121214] px-4 py-3 text-sm font-semibold text-white"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#FFC857]" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
