# TalentFlow — A Mini Hiring Platform

Front-end-only hiring platform (ATS) for HR teams: jobs board, 1,000-candidate virtualized directory & 60fps Kanban pipeline, and a job-specific assessment studio + runtime. No real backend — **MSW v2** simulates the network layer (`200–1200ms` latency, `~8%–12%` write error rate) and writes through to **IndexedDB (Dexie)** so all state survives page refreshes.

## Links

- **Live Deployed App:** https://talentflow-silk-zeta.vercel.app
- **GitHub Repository:** https://github.com/Nikhil14022004/Talentflow

## Setup

```bash
npm install --legacy-peer-deps
npm run dev       # http://localhost:5173
npm run build     # TypeScript check + production build to dist/
npm run lint      # oxlint check
npm run preview   # serve production build locally
```

> `--legacy-peer-deps` avoids peer dependency range conflicts with `@hookform/resolvers` transitive packages.

On first load the app seeds IndexedDB with **25 jobs** (19 active, 6 archived), **1,000 candidates** randomly distributed across jobs and stages with full timelines, and **3 assessments** (12 questions each, covering all 6 question types + `showIf` conditional rules). Seeding runs only when IndexedDB is empty, and you can reset anytime using **Reset Demo Data** in the sidebar.

## Architecture

```
src/
  types/
    models.ts         Shared domain types (Job, Candidate, Assessment, AnalyticsSummary)
  db/
    dexie.ts          Dexie schema (jobs, candidates, timelines, notes, assessments, responses)
    seed.ts           One-time deterministic seed + resetAndSeed()
  mocks/
    sim.ts            Artificial latency (200–1200ms), write error rate, input bounds/guards
    jobsHandlers.ts   Jobs CRUD, pagination, sorting, and reorder rollback handlers
    candidatesHandlers.ts  Candidates list/counts, stage transitions, timeline, notes, submissions
    assessmentsHandlers.ts Assessments list/authoring/submission endpoints
    analyticsHandlers.ts   Live aggregate metrics endpoint (/api/analytics)
    handlers.ts       Composed MSW REST handler barrel
    browser.ts        MSW service worker bootstrap
  components/
    Shell.tsx         Collapsible left sidebar (3-line toggle) + Reset Demo Data
    Toast.tsx         Global toast stack for mutation feedback & rollback alerts
    ui.tsx            Card, Button, Badge, Modal (Escape support), Field, EmptyState, ListSkeleton
  features/
    jobs/             Board, pagination, sort, auto-slug modal, DnD reorder rollback, /jobs/:jobId
    candidates/       Virtualized 1000+ table, Add Candidate modal, multi-container Kanban, profile + @mentions
    assessments/      Hub (/assessments), split-pane builder, shared FormRenderer runtime, saved responses
    dashboard/        Live aggregate pipeline & tag charts (Recharts)
```

## Key Technical Decisions

- **MSW + Dexie Write-Through:** MSW intercepts real `fetch` calls at the service worker level (`public/mockServiceWorker.js`) and persists every read/write in IndexedDB so network behavior is authentic while surviving refreshes. All UI components communicate strictly through `/api/*` endpoints.
- **Optimistic Updates & Rollback:** Job priority drag-and-drop and Kanban stage transitions use TanStack Query `onMutate` snapshots and synchronous overrides, rolling back cleanly to the prior state and displaying a toast notification whenever MSW returns a simulated `500`.
- **60fps Virtualization & Multi-Container DnD:** The 1,000+ candidate table uses `@tanstack/react-virtual` inside a strict CSS-contained viewport scroll region (`useDeferredValue` search), while the Kanban board fits all 6 stages on one desktop screen using `@dnd-kit/sortable` with `pointerWithin` collision detection and `DragOverlay`.
- **Shared `FormRenderer` Runtime:** The assessment builder's live preview and candidate submission runtime share the exact same component (`src/features/assessments/FormRenderer.tsx`) and pure validation helpers (`validation.ts`), guaranteeing parity for `showIf` conditional rules and `required` / numeric `min`–`max` / `maxLength` validation.
- **SPA Deployment & Code Splitting:** Route-level `React.lazy` + manual vendor chunks keep initial JS lean, and `vercel.json` rewrites deep links (`/jobs/:jobId`, `/candidates/:id`, `/assessments/:jobId`) to `/index.html` while keeping `/mockServiceWorker.js` directly accessible.

## Known Issues & Trade-Offs

- Candidate list search fetches the stage-scoped dataset (`pageSize=2000`) for instant client-side filtering per spec; scaling beyond ~10,000 candidates would move text search server-side with debounced pagination.
- Kanban columns cap rendered cards at 45 per stage (filtered across all 1,000 candidates via search or job selector) to keep drag-and-drop responsive on one screen.
- All persistence is local to the browser's IndexedDB (`talentflow`), so each browser profile maintains its own seeded/edited state.
