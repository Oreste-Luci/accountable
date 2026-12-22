import type { Tone } from '@/shared/ui/Badge';

export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';

interface StageDetails {
  key: Stage;
  name: string;
  tone: Tone;
  /** The stage's color, for dots, bars and charts. */
  color: string;
  /** The backend sets this. It's repeated here so forms and the board can show it at once. */
  usualProbability: number;
}

export const STAGES: readonly StageDetails[] = [
  { key: 'new', name: 'New', tone: 'sea-green', color: 'var(--sea-green)', usualProbability: 10 },
  { key: 'qualified', name: 'Qualified', tone: 'marigold', color: 'var(--marigold)', usualProbability: 20 },
  { key: 'proposal', name: 'Proposal', tone: 'coral', color: 'var(--coral)', usualProbability: 40 },
  { key: 'negotiation', name: 'Negotiation', tone: 'cerulean', color: 'var(--cerulean)', usualProbability: 60 },
  { key: 'won', name: 'Won', tone: 'midnight', color: 'var(--midnight)', usualProbability: 100 },
  { key: 'lost', name: 'Lost', tone: 'lost', color: 'var(--lost)', usualProbability: 0 },
];

export const OPEN_STAGES = STAGES.slice(0, 4);

const byKey = Object.fromEntries(STAGES.map((stage) => [stage.key, stage])) as Record<
  Stage,
  StageDetails
>;

export function stageDetails(stage: Stage): StageDetails {
  return byKey[stage];
}

export function isOpen(stage: Stage): boolean {
  return stage !== 'won' && stage !== 'lost';
}
