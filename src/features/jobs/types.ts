import type { Job, JobStatus } from '../../db/dexie';

export type JobSort = 'order' | 'title' | 'newest';

export interface JobsQueryParams {
  search: string;
  status: string;
  tag: string;
  sort: JobSort;
  page: number;
  pageSize: number;
}

export interface JobsResponse {
  items: Job[];
  total: number;
  page: number;
  pageSize: number;
  allTags: string[];
}

export interface ReorderJobPayload {
  id: string;
  fromOrder: number;
  toOrder: number;
}

export interface UpdateJobPayload {
  id: string;
  patch: Partial<Job> & { status?: JobStatus };
}
