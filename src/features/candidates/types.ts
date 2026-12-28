import type { Candidate, Stage } from '../../db/dexie';

export interface CandidatesResponse {
  items: Candidate[];
  total: number;
  page: number;
  pageSize: number;
  stageCounts?: Record<Stage, number>;
}

export interface CreateCandidatePayload {
  name: string;
  email: string;
  jobId: string;
  stage: Stage;
}
