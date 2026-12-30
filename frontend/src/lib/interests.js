import { Scale, Landmark, Trophy, Cpu, Film, Bike, GraduationCap, Sprout } from 'lucide-react';

// Gradients from docs/UIUX.md — dark, always behind the glass.
export const INTERESTS = [
  { id: 'rules', gradient: ['#2B1E7A', '#0E5E6F'], Icon: Scale },
  { id: 'politics', gradient: ['#3B2259', '#1C2F63'], Icon: Landmark },
  { id: 'sports', gradient: ['#0F5C3A', '#0B3050'], Icon: Trophy },
  { id: 'tech', gradient: ['#123A8C', '#3A1670'], Icon: Cpu },
  { id: 'entertainment', gradient: ['#7A1E5C', '#2C1558'], Icon: Film },
];

const BY_ID = Object.fromEntries(INTERESTS.map((item) => [item.id, item]));

export function getInterest(id) {
  return BY_ID[id] || BY_ID.rules;
}

export function interestGradient(id) {
  const [from, to] = getInterest(id).gradient;
  return `linear-gradient(160deg, ${from} 0%, ${to} 100%)`;
}

// Stage colours from docs/UIUX.md (text is always #0B1030).
export const STAGE_COLORS = {
  reported: '#D5D8E8',
  announced: '#FFC857',
  proposed: '#FFC857',
  passed: '#FFC857',
  notified: '#8FD3FF',
  in_force: '#7EE2A8',
  changed: '#FFA3A3',
  withdrawn: '#FFA3A3',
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
