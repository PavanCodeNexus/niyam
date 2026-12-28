import React from 'react';

const STAGES = ['reported', 'announced', 'proposed', 'passed', 'notified', 'in_force'];
const STAGE_LABELS = {
  reported: 'Reported',
  announced: 'Announced',
  proposed: 'Proposed',
  passed: 'Passed',
  notified: 'Notified',
  in_force: 'In Force',
};

export default function RuleTrack({ currentStage, showBadge = false }) {
  if (showBadge && (currentStage === 'changed' || currentStage === 'withdrawn')) {
    return (
      <span className="px-3 py-1 rounded-full bg-[#FFA3A3] text-[#0B1030] text-xs font-semibold">
        {currentStage === 'changed' ? 'Changed' : 'Withdrawn'}
      </span>
    );
  }

  const currentIndex = STAGES.indexOf(currentStage);

  return (
    <div className="flex items-center gap-1 px-4 py-2 bg-white/5 rounded-lg border border-white/10">
      {STAGES.map((stage, idx) => (
        <div key={stage} className="flex flex-col items-center gap-1">
          <div
            className={`w-2 h-2 rounded-full transition-colors ${currentIndex >= idx ? 'bg-[#FFC857]' : 'bg-white/20'}`}
          />
          <span className={`text-[10px] ${currentIndex >= idx ? 'text-white font-semibold' : 'text-text-soft'}`}>
            {STAGE_LABELS[stage]}
          </span>
          {idx < STAGES.length - 1 && (
            <div className={`w-4 h-[1px] ${currentIndex > idx ? 'bg-[#FFC857]' : 'bg-white/10'}`} />
          )}
        </div>
      ))}
    </div>
  );
}
