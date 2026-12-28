import { delay } from 'msw';
import type { JobStatus, Stage } from '../types/models';

export const VALID_STAGES: readonly Stage[] = ['applied', 'screen', 'tech', 'offer', 'hired', 'rejected'];
export const VALID_JOB_STATUSES: readonly JobStatus[] = ['active', 'archived'];

/**
 * Purpose: Injects realistic 200–1200ms simulated network latency on MSW endpoints.
 * Why needed: Exercises loading states and optimistic UI transitions per assignment spec.
 */
export const jitter = (): Promise<void> => delay(200 + Math.random() * 1000);

/**
 * Purpose: Simulates transient write endpoint failures at the configured rate.
 * Why needed: Verifies optimistic update rollback and error recovery paths.
 */
export const shouldFail = (rate = 0.08): boolean => Math.random() < rate;

/**
 * Purpose: Safely parses and bounds pagination integers from query parameters.
 * Why needed: Prevents negative, NaN, or unbounded page sizes from degrading query slices.
 */
export function parseBoundedInt(raw: string | null, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

export function isValidStage(value: unknown): value is Stage {
  return typeof value === 'string' && (VALID_STAGES as readonly string[]).includes(value);
}

export function isValidJobStatus(value: unknown): value is JobStatus {
  return typeof value === 'string' && (VALID_JOB_STATUSES as readonly string[]).includes(value);
}
