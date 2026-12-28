import { http, HttpResponse } from 'msw';
import { db } from '../db/dexie';
import type { Section } from '../types/models';
import { jitter, shouldFail } from './sim';

/**
 * Purpose: MSW REST handlers for listing, authoring, and submitting job assessments.
 * Why needed: Routes all assessment reads/writes through the simulated network layer.
 */
export const assessmentsHandlers = [
  http.get('/api/assessments', async () => {
    await jitter();
    const list = await db.assessments.toArray();
    return HttpResponse.json(list);
  }),

  http.get('/api/assessments/:jobId', async ({ params }) => {
    await jitter();
    const assessment = await db.assessments.get(params.jobId as string);
    return HttpResponse.json(assessment || null);
  }),

  http.put('/api/assessments/:jobId', async ({ request, params }) => {
    await jitter();
    if (shouldFail()) return HttpResponse.json({ message: 'Simulated 500: Failed to save assessment' }, { status: 500 });
    const body = (await request.json().catch(() => null)) as { title?: string; sections?: Section[] } | null;
    if (!body || !body.title?.trim() || !Array.isArray(body.sections)) {
      return HttpResponse.json({ message: 'Assessment title and sections are required' }, { status: 400 });
    }
    const assessment = {
      jobId: params.jobId as string,
      title: body.title.trim().slice(0, 140),
      sections: body.sections,
      updatedAt: new Date().toISOString(),
    };
    await db.assessments.put(assessment);
    return HttpResponse.json(assessment);
  }),

  http.get('/api/assessments/:jobId/responses', async ({ params }) => {
    await jitter();
    const rows = await db.responses.where('jobId').equals(params.jobId as string).toArray();
    rows.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    return HttpResponse.json(rows);
  }),

  http.post('/api/assessments/:jobId/submit', async ({ request, params }) => {
    await jitter();
    if (shouldFail()) {
      return HttpResponse.json({ message: 'Simulated 500: Submission failed, please retry' }, { status: 500 });
    }
    const body = (await request.json().catch(() => null)) as {
      candidateId?: string;
      answers?: Record<string, unknown>;
    } | null;
    if (!body || !body.candidateId || !body.answers || typeof body.answers !== 'object') {
      return HttpResponse.json({ message: 'Candidate ID and answers payload required' }, { status: 400 });
    }
    const response = {
      id: crypto.randomUUID(),
      jobId: params.jobId as string,
      candidateId: body.candidateId,
      answers: body.answers,
      submittedAt: new Date().toISOString(),
    };
    await db.responses.add(response);
    return HttpResponse.json(response, { status: 201 });
  }),
];
