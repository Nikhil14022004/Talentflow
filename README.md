# TalentFlow — A Mini Hiring Platform

Front-end-only hiring platform (ATS) for HR teams: jobs board, 1,000-candidate directory & Kanban pipeline, and a job-specific assessment studio + runtime. No real backend — **MSW** simulates the network layer (`200–1200ms` latency, `~8%–12%` write error rate) and writes through to **IndexedDB (Dexie)** so all state survives page refreshes.

## Setup

```bash
npm install --legacy-peer-deps
npm run dev       # http://localhost:5173
npm run build     # TypeScript check + production build to dist/
npm run lint      # oxlint check
npm run preview   # serve production build locally
```

> `--legacy-peer-deps` may be needed if `@hookform/resolvers` peer range conflicts with a transitive package version.

On first load the app seeds IndexedDB with **25 jobs** (19 active, 6 archived), **1,000 candidates** randomly distributed across jobs and stages with full timelines, and **3 assessments** (12 questions each, covering all 6 question types + `showIf` conditional rules). Seeding runs only when IndexedDB is empty, and you can reset anytime using **Reset Demo Data** in the sidebar.

## Architecture

```
src/
  db/
    dexie.ts          Dexie schema (jobs, candidates, timelines, notes, assessments, responses)
    seed.ts           One-time deterministic seed + resetAndSeed()
  mocks/
    handlers.ts       MSW REST handlers (latency 200–1200ms, simulated 500s, Dexie write-through)
    browser.ts        MSW worker registration
  components/
    Shell.tsx         Persistent sidebar layout, MSW status indicator, Reset Demo Data
    Toast.tsx         Global toast stack for mutation feedback & rollback alerts
    ui.tsx            Card, Button, Badge, Modal, Field, EmptyState, ListSkeleton
  features/
    jobs/             Board, pagination, sort, auto-slug modal, DnD reorder rollback, /jobs/:jobId
    candidates/       Virtualized 1000+ list, Add Candidate modal, DragOverlay Kanban, profile + @mentions
    assessments/      Hub (/assessments), split-pane builder, shared FormRenderer runtime, saved responses
    dashboard/        Live aggregate pipeline & tag charts (Recharts)
```

## Key Technical Decisions

- **MSW + Dexie Write-Through:** MSW intercepts real `fetch` calls at the service worker level (`public/mockServiceWorker.js`) and persists every read/write in IndexedDB so network behavior is authentic while surviving refreshes.
- **Optimistic Updates & Rollback:** Job priority drag-and-drop and Kanban stage transitions use TanStack Query `onMutate` snapshots, rolling back immediately to the exact prior state and displaying a toast notification whenever MSW returns a simulated `500`.
- **Shared `FormRenderer` Runtime:** The assessment builder's live preview and candidate submission runtime share the exact same component (`src/features/assessments/FormRenderer.tsx`), guaranteeing parity for `showIf` conditional rules and `required` / numeric `min`–`max` / `maxLength` validation.
- **SPA Deployment:** `vercel.json` rewrites deep links (`/jobs/:jobId`, `/candidates/:id`, `/assessments/:jobId`) to `/index.html` while keeping `/mockServiceWorker.js` directly accessible.
