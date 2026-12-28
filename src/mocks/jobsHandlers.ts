import { http, HttpResponse } from 'msw';
import { db } from '../db/dexie';
import type { Job } from '../types/models';
import { isValidJobStatus, jitter, parseBoundedInt, shouldFail } from './sim';

/**
 * Purpose: MSW REST handlers for Jobs Board CRUD, pagination, filtering, and reorder rollback.
 * Why needed: Decouples job network simulation from other domains for maintainability.
 */
export const jobsHandlers = [
  http.get('/api/jobs', async ({ request }) => {
    await jitter();
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const status = url.searchParams.get('status') || '';
    const tag = url.searchParams.get('tag') || '';
    const page = parseBoundedInt(url.searchParams.get('page'), 1, 1, 500);
    const pageSize = parseBoundedInt(url.searchParams.get('pageSize'), 10, 1, 1000);
    const sort = url.searchParams.get('sort') || 'order';

    const rawJobs = await db.jobs.toArray();
    const allTags = Array.from(new Set(rawJobs.flatMap((j) => j.tags))).sort();

    let filtered = rawJobs;
    if (search) {
      filtered = filtered.filter(
        (j) =>
          j.title.toLowerCase().includes(search) ||
          j.slug.toLowerCase().includes(search) ||
          j.tags.some((t) => t.toLowerCase().includes(search)),
      );
    }
    if (status && isValidJobStatus(status)) filtered = filtered.filter((j) => j.status === status);
    if (tag) filtered = filtered.filter((j) => j.tags.includes(tag));

    filtered.sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (sort === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return a.order - b.order;
    });

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);
    return HttpResponse.json({ items, total, page, pageSize, allTags });
  }),

  http.post('/api/jobs', async ({ request }) => {
    await jitter();
    if (shouldFail()) return HttpResponse.json({ message: 'Simulated 500: Failed to create job' }, { status: 500 });

    const body = (await request.json().catch(() => null)) as Partial<Job> | null;
    if (!body || !body.title?.trim()) {
      return HttpResponse.json({ message: 'Job title is required' }, { status: 400 });
    }
    const slug = (body.slug || '').trim().toLowerCase();
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      return HttpResponse.json({ message: 'Valid slug (lowercase letters, numbers, hyphens) is required' }, { status: 400 });
    }
    if (body.status !== undefined && !isValidJobStatus(body.status)) {
      return HttpResponse.json({ message: 'Invalid job status' }, { status: 400 });
    }

    const duplicate = await db.jobs.where('slug').equals(slug).first();
    if (duplicate) {
      return HttpResponse.json({ message: 'Slug already exists' }, { status: 409 });
    }

    const count = await db.jobs.count();
    const job: Job = {
      id: crypto.randomUUID(),
      title: body.title.trim().slice(0, 120),
      slug,
      status: body.status || 'active',
      tags: Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12) : [],
      order: count,
      company: body.company?.trim() || undefined,
      location: body.location?.trim() || undefined,
      salary: body.salary?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    await db.jobs.add(job);
    return HttpResponse.json(job, { status: 201 });
  }),

  http.patch('/api/jobs/:id', async ({ request, params }) => {
    await jitter();
    if (shouldFail()) return HttpResponse.json({ message: 'Simulated 500: Failed to update job' }, { status: 500 });

    const body = (await request.json().catch(() => null)) as Partial<Job> | null;
    if (!body) return HttpResponse.json({ message: 'Invalid request body' }, { status: 400 });
    if (body.status !== undefined && !isValidJobStatus(body.status)) {
      return HttpResponse.json({ message: 'Invalid job status' }, { status: 400 });
    }
    if (body.slug !== undefined) {
      const normalized = body.slug.trim().toLowerCase();
      if (!/^[a-z0-9-]+$/.test(normalized)) {
        return HttpResponse.json({ message: 'Invalid slug format' }, { status: 400 });
      }
      const duplicate = await db.jobs.where('slug').equals(normalized).first();
      if (duplicate && duplicate.id !== params.id) {
        return HttpResponse.json({ message: 'Slug already exists' }, { status: 409 });
      }
      body.slug = normalized;
    }

    const updatedCount = await db.jobs.update(params.id as string, body);
    if (updatedCount === 0) return HttpResponse.json({ message: 'Job not found' }, { status: 404 });
    const updated = await db.jobs.get(params.id as string);
    return HttpResponse.json(updated);
  }),

  http.patch('/api/jobs/:id/reorder', async ({ request, params }) => {
    await jitter();
    if (shouldFail(0.12)) {
      return HttpResponse.json({ message: 'Simulated 500: Reorder failed, rolling back' }, { status: 500 });
    }
    const body = (await request.json().catch(() => null)) as { fromOrder?: number; toOrder?: number } | null;
    if (!body || typeof body.toOrder !== 'number' || !Number.isFinite(body.toOrder)) {
      return HttpResponse.json({ message: 'Invalid reorder payload' }, { status: 400 });
    }

    const all = await db.jobs.orderBy('order').toArray();
    const fromIdx = all.findIndex((j) => j.id === params.id);
    if (fromIdx === -1) return HttpResponse.json({ message: 'Job not found' }, { status: 404 });

    // Resolve target index against global order before clamping to array bounds
    const foundTargetIdx = all.findIndex((j) => j.order === body.toOrder);
    const rawTarget = foundTargetIdx !== -1 ? foundTargetIdx : body.toOrder;
    const resolvedTarget = Math.max(0, Math.min(all.length - 1, rawTarget));

    const [moved] = all.splice(fromIdx, 1);
    all.splice(resolvedTarget, 0, moved);
    await db.transaction('rw', db.jobs, async () => {
      await Promise.all(all.map((j, idx) => db.jobs.update(j.id, { order: idx })));
    });
    return HttpResponse.json({ fromOrder: body.fromOrder, toOrder: body.toOrder });
  }),
];
