import { http, HttpResponse } from 'msw';
import { db } from '../db/dexie';
import type { Candidate, Stage } from '../types/models';
import { isValidStage, jitter, parseBoundedInt, shouldFail } from './sim';

const EMPTY_STAGE_COUNTS: Record<Stage, number> = {
  applied: 0,
  screen: 0,
  tech: 0,
  offer: 0,
  hired: 0,
  rejected: 0,
};

/**
 * Purpose: MSW REST handlers for Candidates, stage transitions, timeline, notes, and submissions.
 * Why needed: Enforces input validation and keeps IndexedDB writes behind the simulated network layer.
 */
export const candidatesHandlers = [
  http.get('/api/candidates', async ({ request }) => {
    await jitter();
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const stage = url.searchParams.get('stage') || '';
    const jobId = url.searchParams.get('jobId') || '';
    const page = parseBoundedInt(url.searchParams.get('page'), 1, 1, 500);
    const pageSize = parseBoundedInt(url.searchParams.get('pageSize'), 50, 1, 2000);

    const rawCandidates = await db.candidates.toArray();
    const scopedByJob = jobId ? rawCandidates.filter((c) => c.jobId === jobId) : rawCandidates;

    const stageCounts = { ...EMPTY_STAGE_COUNTS };
    for (const c of scopedByJob) {
      stageCounts[c.stage] = (stageCounts[c.stage] || 0) + 1;
    }

    let filtered = scopedByJob;
    if (search) {
      filtered = filtered.filter(
        (c) => c.name.toLowerCase().includes(search) || c.email.toLowerCase().includes(search),
      );
    }
    if (stage && isValidStage(stage)) filtered = filtered.filter((c) => c.stage === stage);

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);
    return HttpResponse.json({ items, total, page, pageSize, stageCounts });
  }),

  http.post('/api/candidates', async ({ request }) => {
    await jitter();
    if (shouldFail()) return HttpResponse.json({ message: 'Simulated 500: Failed to add candidate' }, { status: 500 });

    const body = (await request.json().catch(() => null)) as Partial<Candidate> | null;
    if (!body || !body.name?.trim() || !body.email?.trim()) {
      return HttpResponse.json({ message: 'Name and email are required' }, { status: 400 });
    }
    const stage = body.stage ?? 'applied';
    if (!isValidStage(stage)) {
      return HttpResponse.json({ message: 'Invalid candidate stage' }, { status: 400 });
    }

    const now = new Date().toISOString();
    const candidate: Candidate = {
      id: crypto.randomUUID(),
      name: body.name.trim().slice(0, 120),
      email: body.email.trim().toLowerCase().slice(0, 160),
      jobId: body.jobId || '',
      stage,
      appliedAt: now,
    };
    await db.candidates.add(candidate);
    await db.timelines.add({
      id: crypto.randomUUID(),
      candidateId: candidate.id,
      stage: candidate.stage,
      note: 'Application submitted',
      at: now,
    });
    return HttpResponse.json(candidate, { status: 201 });
  }),

  http.patch('/api/candidates/:id', async ({ request, params }) => {
    await jitter();
    if (shouldFail()) {
      return HttpResponse.json({ message: 'Simulated 500: Stage update failed, rolling back' }, { status: 500 });
    }
    const body = (await request.json().catch(() => null)) as Partial<Candidate> | null;
    if (!body) return HttpResponse.json({ message: 'Invalid payload' }, { status: 400 });
    if (body.stage !== undefined && !isValidStage(body.stage)) {
      return HttpResponse.json({ message: 'Invalid candidate stage' }, { status: 400 });
    }

    const updatedCount = await db.candidates.update(params.id as string, body);
    if (updatedCount === 0) return HttpResponse.json({ message: 'Candidate not found' }, { status: 404 });

    if (body.stage) {
      await db.timelines.add({
        id: crypto.randomUUID(),
        candidateId: params.id as string,
        stage: body.stage,
        at: new Date().toISOString(),
      });
    }
    const updated = await db.candidates.get(params.id as string);
    return HttpResponse.json(updated);
  }),

  http.get('/api/candidates/:id/timeline', async ({ params }) => {
    await jitter();
    const rows = await db.timelines.where('candidateId').equals(params.id as string).sortBy('at');
    return HttpResponse.json(rows);
  }),

  http.get('/api/candidates/:id/notes', async ({ params }) => {
    await jitter();
    const rows = await db.notes.where('candidateId').equals(params.id as string).toArray();
    rows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return HttpResponse.json(rows);
  }),

  http.post('/api/candidates/:id/notes', async ({ request, params }) => {
    await jitter();
    if (shouldFail()) return HttpResponse.json({ message: 'Simulated 500: Failed to save note' }, { status: 500 });
    const body = (await request.json().catch(() => null)) as { text?: string } | null;
    const text = body?.text?.trim();
    if (!text) return HttpResponse.json({ message: 'Note text cannot be empty' }, { status: 400 });
    const note = {
      id: crypto.randomUUID(),
      candidateId: params.id as string,
      text: text.slice(0, 2000),
      createdAt: new Date().toISOString(),
    };
    await db.notes.add(note);
    return HttpResponse.json(note, { status: 201 });
  }),

  http.get('/api/candidates/:id/submissions', async ({ params }) => {
    await jitter();
    const rows = await db.responses.where('candidateId').equals(params.id as string).toArray();
    rows.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    return HttpResponse.json(rows);
  }),
];
