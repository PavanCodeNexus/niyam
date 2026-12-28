import React from 'react';

const STAGE_COLORS = {
  reported: 'bg-[#D5D8E8] text-[#0B1030]',
  announced: 'bg-[#FFC857] text-[#0B1030]',
  proposed: 'bg-[#FFC857] text-[#0B1030]',
  passed: 'bg-[#FFC857] text-[#0B1030]',
  notified: 'bg-[#8FD3FF] text-[#0B1030]',
  in_force: 'bg-[#7EE2A8] text-[#0B1030]',
  changed: 'bg-[#FFA3A3] text-[#0B1030]',
  withdrawn: 'bg-[#FFA3A3] text-[#0B1030]',
};

export default function StageBadge({ stage }) {
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${STAGE_COLORS[stage] || STAGE_COLORS.reported}`}>
      {stage}
    </span>
  );
}
