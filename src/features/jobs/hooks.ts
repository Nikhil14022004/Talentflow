import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useToast } from '../../components/toastContext';
import type { Job } from '../../db/dexie';
import type { JobsQueryParams, JobsResponse, ReorderJobPayload, UpdateJobPayload } from './types';

/**
 * Purpose: Fetches paginated, filtered, and sorted jobs from the simulated REST API.
 * Why needed: Drives server-like pagination and filtering on the Jobs Board.
 */
export function useJobs(params: JobsQueryParams) {
  const qs = new URLSearchParams({
    search: params.search,
    status: params.status,
    tag: params.tag,
    sort: params.sort,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  return useQuery({
    queryKey: ['jobs', params],
    queryFn: () => api.get<JobsResponse>(`/api/jobs?${qs}`),
    placeholderData: (prev) => prev,
  });
}

/**
 * Purpose: Fetches a lightweight list of all jobs for dropdown selectors and lookups.
 * Why needed: Allows candidate creation and assessment hub selectors to reference any job.
 */
export function useAllJobs() {
  return useQuery({
    queryKey: ['jobs', 'all-lookup'],
    queryFn: () => api.get<JobsResponse>('/api/jobs?page=1&pageSize=500&sort=order'),
  });
}

/**
 * Purpose: Fetches a single job by ID for the `/jobs/:jobId` deep-link route.
 * Why needed: Supports direct navigation and page refreshes on a job detail URL.
 */
export function useJob(jobId: string) {
  return useQuery({
    queryKey: ['job', jobId],
    queryFn: async () => {
      const res = await api.get<JobsResponse>('/api/jobs?search=&status=&page=1&pageSize=1000');
      const job = res.items.find((j) => j.id === jobId);
      if (!job) throw new Error('Job not found');
      return job;
    },
    enabled: Boolean(jobId),
  });
}

/**
 * Purpose: Creates a new job and invalidates job queries on success.
 * Why needed: Surfaces simulated network errors cleanly via toast notifications.
 */
export function useCreateJob() {
  const qc = useQueryClient();
  const { notify } = useToast();
  return useMutation({
    mutationFn: (job: Partial<Job>) => api.post<Job>('/api/jobs', job),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      notify({ title: 'Job created', message: `"${created.title}" is now live.`, tone: 'success' });
    },
    onError: (err: Error) => {
      notify({ title: 'Create failed', message: err.message, tone: 'error' });
    },
  });
}

/**
 * Purpose: Updates job details or archives/unarchives a job with toast feedback.
 * Why needed: Keeps board, detail view, and lookup caches synchronized after edits.
 */
export function useUpdateJob() {
  const qc = useQueryClient();
  const { notify } = useToast();
  return useMutation({
    mutationFn: ({ id, patch }: UpdateJobPayload) => api.patch<Job>(`/api/jobs/${id}`, patch),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: ['job', updated.id] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      notify({ title: 'Job updated', message: `"${updated.title}" saved.`, tone: 'success' });
    },
    onError: (err: Error) => {
      notify({ title: 'Update failed', message: err.message, tone: 'error' });
    },
  });
}

/**
 * Purpose: Optimistically reorders jobs in cache and rolls back on simulated 500 failure.
 * Why needed: Delivers instant drag-and-drop UX while safely reverting when writes fail.
 */
export function useReorderJob() {
  const qc = useQueryClient();
  const { notify } = useToast();
  return useMutation({
    mutationFn: ({ id, fromOrder, toOrder }: ReorderJobPayload) =>
      api.patch(`/api/jobs/${id}/reorder`, { fromOrder, toOrder }),
    onMutate: async ({ id, toOrder }) => {
      await qc.cancelQueries({ queryKey: ['jobs'] });
      const snapshots = qc.getQueriesData<JobsResponse>({ queryKey: ['jobs'] });
      snapshots.forEach(([key, data]) => {
        if (!data || !Array.isArray(data.items)) return;
        const items = [...data.items];
        const fromIdx = items.findIndex((j) => j.id === id);
        if (fromIdx === -1) return;
        const toIdx = items.findIndex((j) => j.order === toOrder);
        if (toIdx === -1) return;
        const [moved] = items.splice(fromIdx, 1);
        items.splice(toIdx, 0, moved);
        qc.setQueryData(key, { ...data, items });
      });
      return { snapshots };
    },
    onError: (err: Error, _vars, context) => {
      context?.snapshots.forEach(([key, data]) => {
        if (data) qc.setQueryData(key, data);
      });
      notify({
        title: 'Reorder rolled back',
        message: err.message || 'Server returned 500. Restored previous job order.',
        tone: 'error',
      });
    },
    onSuccess: () => {
      notify({ title: 'Order saved', message: 'Job priority order persisted.', tone: 'success' });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['jobs'] }),
  });
}
