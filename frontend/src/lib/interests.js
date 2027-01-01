import { Scale, Landmark, Trophy, Cpu, Film, Bike, GraduationCap, Sprout, Newspaper, Bell } from 'lucide-react';

// Wrapped gradients from docs/UIUX.md — electric-blue family ending in ink, always behind the glass.
export const INTERESTS = [
  { id: 'rules', gradient: ['#2B3BFF', '#121214'], Icon: Scale },
  { id: 'general', gradient: ['#2A3AD0', '#121214'], Icon: Newspaper },
  { id: 'politics', gradient: ['#3B2FC4', '#121214'], Icon: Landmark },
  { id: 'sports', gradient: ['#0F7A63', '#121214'], Icon: Trophy },
  { id: 'tech', gradient: ['#1E44E6', '#121214'], Icon: Cpu },
  { id: 'entertainment', gradient: ['#6A2FC4', '#121214'], Icon: Film },
];

// Alerts are server-assigned for student profiles; not a user-selectable topic.
const ALERTS_META = { id: 'alerts', gradient: ['#A86A0A', '#121214'], Icon: Bell };

const BY_ID = Object.fromEntries(
  [...INTERESTS, ALERTS_META].map((item) => [item.id, item])
);

export function getInterest(id) {
  return BY_ID[id] || BY_ID.general;
}

export function interestGradient(id) {
  const [from, to] = getInterest(id).gradient;
  return `linear-gradient(160deg, ${from} 0%, ${to} 100%)`;
}

// Stage colours from docs/UIUX.md (text is always #121214).
export const STAGE_COLORS = {
  reported: '#C9CEF0',
  announced: '#FFC857',
  proposed: '#5EF2C8',
  passed: '#E6FF55',
  notified: '#C9CEF0',
  in_force: '#E6FF55',
  changed: '#FFC857',
  withdrawn: '#FFFFFF',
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
