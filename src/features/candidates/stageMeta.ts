import type { Stage } from '../../db/dexie';

export const STAGES: Stage[] = ['applied', 'screen', 'tech', 'offer', 'hired', 'rejected'];

const labels: Record<Stage, string> = {
  applied: 'Applied', screen: 'Screen', tech: 'Tech', offer: 'Offer', hired: 'Hired', rejected: 'Rejected',
};

const tones: Record<Stage, 'default' | 'blue' | 'accent' | 'gold' | 'jade' | 'rust'> = {
  applied: 'default', screen: 'blue', tech: 'accent', offer: 'gold', hired: 'jade', rejected: 'rust',
};

export const stageLabel = (s: string) => labels[s as Stage] ?? s;
export const stageTone = (s: string) => tones[s as Stage] ?? 'default';
