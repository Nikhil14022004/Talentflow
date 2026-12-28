import { http, HttpResponse } from 'msw';
import { db } from '../db/dexie';
import { STAGES, stageLabel } from '../features/candidates/stageMeta';
import type { AnalyticsSummary } from '../types/models';
import { jitter } from './sim';

/**
 * Purpose: MSW endpoint computing aggregate hiring analytics from IndexedDB.
 * Why needed: Keeps DashboardPage routed through the simulated API rather than querying Dexie directly.
 */
export const analyticsHandlers = [
  http.get('/api/analytics', async () => {
    await jitter();
    const [jobs, candidates] = await Promise.all([db.jobs.toArray(), db.candidates.toArray()]);

    const activeJobs = jobs.filter((j) => j.status === 'active').length;
    const archivedJobs = jobs.filter((j) => j.status === 'archived').length;

    const tagCounts: Record<string, number> = {};
    jobs.forEach((j) => j.tags.forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));
    const jobsByTag = Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);

    const pipeline = STAGES.map((s) => ({
      stage: stageLabel(s),
      count: candidates.filter((c) => c.stage === s).length,
    }));

    const volumeMap: Record<string, number> = {};
    candidates.forEach((c) => { volumeMap[c.jobId] = (volumeMap[c.jobId] || 0) + 1; });
    const jobTitleMap = new Map(jobs.map((j) => [j.id, j.title]));
    const topJobs = Object.entries(volumeMap)
      .map(([jobId, count]) => ({ title: jobTitleMap.get(jobId) ?? 'Unknown', count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const summary: AnalyticsSummary = {
      activeJobs,
      archivedJobs,
      totalCandidates: candidates.length,
      totalTags: Object.keys(tagCounts).length,
      jobsByTag,
      pipeline,
      topJobs,
    };

    return HttpResponse.json(summary);
  }),
];
