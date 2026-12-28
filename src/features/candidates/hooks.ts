import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useToast } from '../../components/toastContext';
import type { AssessmentResponse, Candidate, CandidateNote, Stage, TimelineEntry } from '../../types/models';
import type { CandidatesResponse, CreateCandidatePayload } from './types';

/**
 * Purpose: Fetches candidates filtered server-side by stage and optional jobId.
 * Why needed: Supplies 1,000+ records to the virtualized list and Kanban board with stage counts.
 */
export function useCandidates(stage: string, jobId = '') {
  return useQuery({
    queryKey: ['candidates', stage, jobId],
    queryFn: () =>
      api.get<CandidatesResponse>(`/api/candidates?search=&stage=${stage}&jobId=${jobId}&page=1&pageSize=2000`),
  });
}

/**
 * Purpose: Fetches a single candidate record for `/candidates/:id`.
 * Why needed: Supports direct deep-linking and refresh on candidate profile pages.
 */
export function useCandidate(id: string) {
  return useQuery({
    queryKey: ['candidate', id],
    queryFn: async () => {
      const res = await api.get<CandidatesResponse>('/api/candidates?search=&stage=&page=1&pageSize=2000');
      const candidate = res.items.find((x) => x.id === id);
      if (!candidate) throw new Error('Candidate not found');
      return candidate;
    },
    enabled: Boolean(id),
  });
}

/**
 * Purpose: Fetches chronological stage transitions for a candidate.
 * Why needed: Renders the activity timeline on the candidate profile route.
 */
export function useTimeline(id: string) {
  return useQuery({
    queryKey: ['timeline', id],
    queryFn: () => api.get<TimelineEntry[]>(`/api/candidates/${id}/timeline`),
    enabled: Boolean(id),
  });
}

/**
 * Purpose: Fetches HR notes attached to a candidate.
 * Why needed: Displays persisted `@mention` notes on the candidate profile.
 */
export function useNotes(id: string) {
  return useQuery({
    queryKey: ['notes', id],
    queryFn: () => api.get<CandidateNote[]>(`/api/candidates/${id}/notes`),
    enabled: Boolean(id),
  });
}

/**
 * Purpose: Fetches assessment responses submitted by a candidate via MSW.
 * Why needed: Keeps data access behind the simulated REST layer rather than querying Dexie directly.
 */
export function useCandidateSubmissions(candidateId: string) {
  return useQuery({
    queryKey: ['candidate-submissions', candidateId],
    queryFn: () => api.get<AssessmentResponse[]>(`/api/candidates/${candidateId}/submissions`),
    enabled: Boolean(candidateId),
  });
}

/**
 * Purpose: Creates a new candidate application via `POST /api/candidates`.
 * Why needed: Completes the candidate application flow with simulated API feedback.
 */
export function useCreateCandidate() {
  const qc = useQueryClient();
  const { notify } = useToast();
  return useMutation({
    mutationFn: (payload: CreateCandidatePayload) => api.post<Candidate>('/api/candidates', payload),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['candidates'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      notify({ title: 'Candidate added', message: `${created.name} added to pipeline.`, tone: 'success' });
    },
    onError: (err: Error) => {
      notify({ title: 'Could not add candidate', message: err.message, tone: 'error' });
    },
  });
}

/**
 * Purpose: Persists a new note (supporting `@mentions`) on a candidate profile.
 * Why needed: Keeps team collaboration notes synced through MSW and Dexie.
 */
export function useAddNote(id: string) {
  const qc = useQueryClient();
  const { notify } = useToast();
  return useMutation({
    mutationFn: (text: string) => api.post(`/api/candidates/${id}/notes`, { text }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notes', id] });
      notify({ title: 'Note saved', tone: 'success' });
    },
    onError: (err: Error) => {
      notify({ title: 'Note failed', message: err.message, tone: 'error' });
    },
  });
}

function patchCacheStage(data: CandidatesResponse, id: string, nextStage: Stage): CandidatesResponse {
  const target = data.items.find((c) => c.id === id);
  if (!target || target.stage === nextStage) return data;
  const prevStage = target.stage;
  const nextCounts = data.stageCounts
    ? {
        ...data.stageCounts,
        [prevStage]: Math.max(0, (data.stageCounts[prevStage] ?? 0) - 1),
        [nextStage]: (data.stageCounts[nextStage] ?? 0) + 1,
      }
    : undefined;

  return {
    ...data,
    items: data.items.map((c) => (c.id === id ? { ...c, stage: nextStage } : c)),
    stageCounts: nextCounts,
  };
}

/**
 * Purpose: Optimistically moves a candidate between pipeline stages without heavy refetch jank.
 * Why needed: Updates cache in-place so Kanban drops stay locked at 60fps and roll back cleanly on 500s.
 */
export function useUpdateCandidateStage() {
  const qc = useQueryClient();
  const { notify } = useToast();
  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: Stage }) =>
      api.patch<Candidate>(`/api/candidates/${id}`, { stage }),
    onMutate: async ({ id, stage }) => {
      const snapshots = qc.getQueriesData<CandidatesResponse>({ queryKey: ['candidates'] });
      snapshots.forEach(([key, data]) => {
        if (!data || !Array.isArray(data.items)) return;
        qc.setQueryData(key, patchCacheStage(data, id, stage));
      });
      const prevCandidate = qc.getQueryData<Candidate>(['candidate', id]);
      if (prevCandidate) qc.setQueryData(['candidate', id], { ...prevCandidate, stage });
      await qc.cancelQueries({ queryKey: ['candidates'] });
      return { snapshots, prevCandidate };
    },
    onError: (err: Error, vars, ctx) => {
      ctx?.snapshots.forEach(([key, data]) => {
        if (data) qc.setQueryData(key, data);
      });
      if (ctx?.prevCandidate) qc.setQueryData(['candidate', vars.id], ctx.prevCandidate);
      notify({
        title: 'Stage move rolled back',
        message: err.message || 'Server returned 500. Candidate restored to previous stage.',
        tone: 'error',
      });
    },
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['timeline', updated.id] });
      qc.invalidateQueries({ queryKey: ['candidate', updated.id] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      notify({ title: 'Moved candidate', message: `${updated.name} → ${updated.stage}`, tone: 'success' });
    },
  });
}
