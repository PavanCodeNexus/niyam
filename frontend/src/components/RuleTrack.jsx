import React from 'react';
import { useApp } from '../App';
import { RULE_STAGES } from '../lib/interests';

// Signature element from UIUX.md: Reported > Announced > Proposed > Passed > Notified > In force.
// Changed/withdrawn rules return null — their badge carries the meaning instead.
export default function RuleTrack({ stage, className = '' }) {
  const { t } = useApp();
  const currentIndex = RULE_STAGES.indexOf(stage);
  if (currentIndex === -1) return null;
  const total = RULE_STAGES.length;
  const aria = t('track_aria', {
    current: currentIndex + 1,
    total,
    stage: t(`stage_${stage}`),
  });

  return (
    <div className={`w-full ${className}`} role="img" aria-label={aria}>
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[8.333%] right-[8.333%] top-[5px] h-[2px] rounded-full bg-white/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[8.333%] top-[5px] h-[2px] rounded-full bg-[#FFC857] transition-all duration-300"
          style={{ width: `${(currentIndex / (total - 1)) * 83.334}%` }}
        />
        <ol className="relative grid grid-cols-6">
          {RULE_STAGES.map((step, idx) => {
            const done = idx < currentIndex;
            const current = idx === currentIndex;
            return (
              <li key={step} className="flex min-w-0 flex-col items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full ${
                    current
                      ? 'scale-125 bg-[#FFC857] ring-4 ring-[#FFC857]/25'
                      : done
                        ? 'bg-[#FFC857]'
                        : 'bg-white/25'
                  }`}
                />
                <span
                  className={`text-center text-[9px] leading-tight sm:text-[10px] ${
                    current ? 'font-bold text-white' : done ? 'text-text-soft' : 'text-text-soft/60'
                  }`}
                >
                  {t(`track_${step}`)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
