import React from 'react';
import { useApp } from '../App';
import { STAGE_COLORS } from '../lib/interests';

// Stage before story: always a colour + a word, text #0B1030 (UIUX.md).
export default function StageBadge({ stage, className = '' }) {
  const { t } = useApp();
  const key = STAGE_COLORS[stage] ? stage : 'reported';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold leading-none text-[#0B1030] ${className}`}
      style={{ backgroundColor: STAGE_COLORS[key] }}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#0B1030]/70" />
      {t(`stage_${key}`)}
    </span>
  );
}
