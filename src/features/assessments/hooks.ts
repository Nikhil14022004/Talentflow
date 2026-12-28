import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useToast } from '../../components/toastContext';
import type { Assessment, AssessmentResponse } from '../../types/models';
import type { SaveAssessmentPayload, SubmitAssessmentPayload } from './types';

/**
 * Purpose: Lists all configured assessments via `GET /api/assessments`.
 * Why needed: Feeds the AssessmentsHubPage without bypassing MSW to query Dexie directly.
 */
export function useAllAssessments() {
  return useQuery({
    queryKey: ['assessments-list'],
    queryFn: () => api.get<Assessment[]>('/api/assessments'),
  });
}

/**
 * Purpose: Fetches the assessment definition for a given jobId.
 * Why needed: Hydrates the builder and live preview from IndexedDB via MSW.
 */
export function useAssessment(jobId: string) {
  return useQuery({
    queryKey: ['assessment', jobId],
    queryFn: () => api.get<Assessment | null>(`/api/assessments/${jobId}`),
    enabled: Boolean(jobId),
  });
}

/**
 * Purpose: Fetches all submitted assessment responses for a job.
 * Why needed: Displays persisted candidate submissions alongside the builder/runtime.
 */
export function useAssessmentResponses(jobId: string) {
  return useQuery({
    queryKey: ['assessment-responses', jobId],
    queryFn: () => api.get<AssessmentResponse[]>(`/api/assessments/${jobId}/responses`),
    enabled: Boolean(jobId),
  });
}

/**
 * Purpose: Persists builder sections and question definitions via `PUT /api/assessments/:jobId`.
 * Why needed: Saves assessment schema changes locally with simulated error notifications.
 */
export function useSaveAssessment(jobId: string) {
  const qc = useQueryClient();
  const { notify } = useToast();
  return useMutation({
    mutationFn: (payload: SaveAssessmentPayload) => api.put<Assessment>(`/api/assessments/${jobId}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assessment', jobId] });
      qc.invalidateQueries({ queryKey: ['assessments-list'] });
      notify({ title: 'Assessment saved', message: 'Builder changes persisted to IndexedDB.', tone: 'success' });
    },
    onError: (err: Error) => {
      notify({ title: 'Save failed', message: err.message, tone: 'error' });
    },
  });
}

/**
 * Purpose: Submits a filled candidate assessment form via `POST /api/assessments/:jobId/submit`.
 * Why needed: Completes the local assessment runtime and refreshes response history.
 */
export function useSubmitAssessment(jobId: string) {
  const qc = useQueryClient();
  const { notify } = useToast();
  return useMutation({
    mutationFn: (payload: SubmitAssessmentPayload) =>
      api.post<AssessmentResponse>(`/api/assessments/${jobId}/submit`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assessment-responses', jobId] });
      qc.invalidateQueries({ queryKey: ['candidate-submissions'] });
      notify({ title: 'Assessment submitted', message: 'Candidate response saved locally.', tone: 'success' });
    },
    onError: (err: Error) => {
      notify({ title: 'Submission failed', message: err.message, tone: 'error' });
    },
  });
}
