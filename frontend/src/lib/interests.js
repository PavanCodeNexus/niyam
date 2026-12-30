import { Scale, Landmark, Trophy, Cpu, Film, Bike, GraduationCap, Sprout } from 'lucide-react';

// Claude-tuned gradients from docs/UIUX.md — warm, dark, always behind the glass.
export const INTERESTS = [
  { id: 'rules', gradient: ['#8A3B24', '#3B1E16'], Icon: Scale },
  { id: 'politics', gradient: ['#6B4A2E', '#2E2620'], Icon: Landmark },
  { id: 'sports', gradient: ['#4A5B38', '#1F2A1D'], Icon: Trophy },
  { id: 'tech', gradient: ['#5A3A5E', '#2A1E2E'], Icon: Cpu },
  { id: 'entertainment', gradient: ['#8A3A52', '#3A1C28'], Icon: Film },
];

const BY_ID = Object.fromEntries(INTERESTS.map((item) => [item.id, item]));

export function getInterest(id) {
  return BY_ID[id] || BY_ID.rules;
}

export function interestGradient(id) {
  const [from, to] = getInterest(id).gradient;
  return `linear-gradient(160deg, ${from} 0%, ${to} 100%)`;
}

// Stage colours from docs/UIUX.md (text is always #1B1B19).
export const STAGE_COLORS = {
  reported: '#C7C1B4',
  announced: '#E7B36A',
  proposed: '#E7B36A',
  passed: '#E7B36A',
  notified: '#A9C7D9',
  in_force: '#9FCB9A',
  changed: '#F2A28A',
  withdrawn: '#F2A28A',
};

export const RULE_STAGES = ['reported', 'announced', 'proposed', 'passed', 'notified', 'in_force'];

export const PROFILES = [
  { id: 'rider', Icon: Bike },
  { id: 'student', Icon: GraduationCap },
  { id: 'rural', Icon: Sprout },
];

export function profileMeta(id) {
  return PROFILES.find((p) => p.id === id) || PROFILES[0];
}
