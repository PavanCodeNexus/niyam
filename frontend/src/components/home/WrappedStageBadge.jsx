import React from 'react';
import { useApp } from '../../App';

// Wrapped status badge: colour + text word, dark ink text on a light fill
// (docs/UIUX.md). Never relies on colour alone.
const STAGE_BADGE_COLORS = {
  reported: '#C9CEF0',
  announced: '#FFC857',
  proposed: '#5EF2C8',
  passed: '#E6FF55',
  notified: '#C9CEF0',
  in_force: '#E6FF55',
  changed: '#FFC857',
  withdrawn: '#FFFFFF',
};

export default function WrappedStageBadge({ stage, className = '' }) {
  const { t } = useApp();
  const key = STAGE_BADGE_COLORS[stage] ? stage : 'reported';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold leading-none text-[#121214] ${className}`}
      style={{ backgroundColor: STAGE_BADGE_COLORS[key] }}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#121214]/70" />
      {t(`stage_${key}`)}
    </span>
  );
}
