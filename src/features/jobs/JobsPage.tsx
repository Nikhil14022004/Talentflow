import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  defaultDropAnimationSideEffects,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DropAnimation,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { Plus, Briefcase, Search } from 'lucide-react';
import { Button, Card, EmptyState, ListSkeleton } from '../../components/ui';
import { useJobs, useUpdateJob, useReorderJob } from './hooks';
import JobRow, { JobRowContent } from './JobRow';
import JobModal from './JobModal';
import type { Job } from '../../db/dexie';
import type { JobSort } from './types';
import './jobs.css';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
];

const DROP_ANIMATION: DropAnimation = {
  duration: 210,
  easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.1)',
  sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.35' } } }),
};

/**
 * Purpose: Viewport-fitted Jobs Board with server-like pagination, filtering, and smooth DnD reorder.
 * Why needed: Lets HR create, edit, archive, and reprioritize job openings on one screen.
 */
export default function JobsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [tag, setTag] = useState('');
  const [sort, setSort] = useState<JobSort>('order');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [modalJob, setModalJob] = useState<Job | 'new' | null>(null);
  const [localOrder, setLocalOrder] = useState<Job[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const { data, isLoading, isFetching } = useJobs({ search, status, tag, sort, page, pageSize });
  const updateJob = useUpdateJob();
  const reorder = useReorderJob();

  const jobs = useMemo(() => localOrder ?? data?.items ?? [], [localOrder, data?.items]);
  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;
  const allTags = data?.allTags ?? [];
  const canReorder = sort === 'order';

  const activeJob = useMemo(
    () => (activeId ? jobs.find((j) => j.id === activeId) ?? null : null),
    [activeId, jobs],
  );

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id || !canReorder) return;
    const oldIndex = jobs.findIndex((j) => j.id === active.id);
    const newIndex = jobs.findIndex((j) => j.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const fromOrder = jobs[oldIndex].order;
    const toOrder = jobs[newIndex].order;
    const next = arrayMove(jobs, oldIndex, newIndex);
    setLocalOrder(next);

    reorder.mutate(
      { id: String(active.id), fromOrder, toOrder },
      { onSettled: () => setLocalOrder(null) },
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="page-head">
        <div>
          <h1 className="display page-title">
            <Briefcase size={22} style={{ color: 'var(--accent)' }} /> Jobs Board
          </h1>
          <p className="page-sub">
            {data?.total ?? 0} matching jobs {isFetching && !isLoading ? '· Syncing…' : ''}
          </p>
        </div>
        <Button size="sm" onClick={() => setModalJob('new')}>
          <Plus size={15} /> Create Job
        </Button>
      </div>

      <Card className="filters-bar">
        <div className="search-wrap">
          <Search size={14} className="search-icon" />
          <input
            placeholder="Search by title, slug, or tag…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <div className="seg-tabs" role="tablist" aria-label="Job status filter">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              className={`seg-tab${status === tab.value ? ' active' : ''}`}
              onClick={() => { setStatus(tab.value); setPage(1); }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select aria-label="Filter by tag" value={tag} onChange={(e) => { setTag(e.target.value); setPage(1); }}>
          <option value="">All Tags</option>
          {allTags.map((t) => <option key={t} value={t}>#{t}</option>)}
        </select>

        <select aria-label="Sort jobs" value={sort} onChange={(e) => { setSort(e.target.value as JobSort); setPage(1); }}>
          <option value="order">Sort: Custom Order</option>
          <option value="title">Sort: Title A–Z</option>
          <option value="newest">Sort: Newest</option>
        </select>
      </Card>

      {!canReorder && (
        <p className="reorder-hint">Drag-and-drop reorder is active when Sort is set to Custom Order.</p>
      )}

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 2 }}>
        {isLoading && !data ? (
          <ListSkeleton rows={5} />
        ) : jobs.length === 0 ? (
          <EmptyState title="No jobs match these filters" hint="Try clearing search, status, or tag filters." />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={jobs.map((j) => j.id)} strategy={verticalListSortingStrategy}>
              <div className="job-list">
                {jobs.map((job) => (
                  <JobRow
                    key={job.id}
                    job={job}
                    reorderDisabled={!canReorder}
                    onEdit={() => setModalJob(job)}
                    onToggleArchive={() =>
                      updateJob.mutate({
                        id: job.id,
                        patch: { status: job.status === 'active' ? 'archived' : 'active' },
                      })
                    }
                  />
                ))}
              </div>
            </SortableContext>
            <DragOverlay dropAnimation={DROP_ANIMATION}>
              {activeJob && (
                <div className="job-row job-row-overlay">
                  <JobRowContent job={activeJob} />
                </div>
              )}
            </DragOverlay>
          </DndContext>
        )}
      </div>

      {data && data.total > 0 && (
        <div className="pagination-bar">
          <span className="pagination-meta">
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, data.total)} of {data.total}
          </span>
          <div className="pagination-controls">
            <select
              aria-label="Jobs per page"
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
            >
              <option value={8}>8 / page</option>
              <option value={15}>15 / page</option>
              <option value={25}>25 / page</option>
            </select>
            <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
            <span className="mono" style={{ fontSize: 12 }}>{page} / {totalPages}</span>
            <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      {modalJob && (
        <JobModal job={modalJob === 'new' ? undefined : modalJob} onClose={() => setModalJob(null)} />
      )}
    </div>
  );
}
