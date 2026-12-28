import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  defaultDropAnimationSideEffects,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type DropAnimation,
} from '@dnd-kit/core';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { Button, ListSkeleton } from '../../components/ui';
import { useAllJobs } from '../jobs/hooks';
import { useCandidates, useUpdateCandidateStage } from './hooks';
import { STAGES } from './stageMeta';
import KanbanColumn, { KanbanCardFace } from './KanbanColumn';
import CandidateModal from './CandidateModal';
import type { Candidate, Stage } from '../../db/dexie';
import './candidates.css';

const DROP_ANIMATION: DropAnimation = {
  duration: 210,
  easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.1)',
  sideEffects: defaultDropAnimationSideEffects({
    styles: { active: { opacity: '0.35' } },
  }),
};

const collisionStrategy: CollisionDetection = (args) => {
  const pointerHits = pointerWithin(args);
  if (pointerHits.length > 0) return pointerHits;
  return rectIntersection(args);
};

/**
 * Purpose: Full-viewport, non-scrolling 6-column Kanban pipeline with silky multi-container DnD.
 * Why needed: Fits all stages (`applied` → `rejected`) on one screen and gives lag-free drag feedback.
 */
export default function BoardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobId, setJobId] = useState(searchParams.get('jobId') || '');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dragStartStage, setDragStartStage] = useState<Stage | null>(null);
  const [stageOverrides, setStageOverrides] = useState<Record<string, Stage>>({});
  const [showAdd, setShowAdd] = useState(false);

  const { data, isLoading } = useCandidates('', jobId);
  const { data: jobsData } = useAllJobs();
  const updateStage = useUpdateCandidateStage();

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const jobMap = useMemo(() => {
    const map = new Map<string, string>();
    (jobsData?.items ?? []).forEach((j) => map.set(j.id, j.title));
    return map;
  }, [jobsData]);

  const effectiveItems = useMemo(() => {
    const raw = data?.items ?? [];
    const q = search.trim().toLowerCase();
    return raw
      .map((c) => (stageOverrides[c.id] ? { ...c, stage: stageOverrides[c.id] } : c))
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
  }, [data, search, stageOverrides]);

  const { byStage, stageTotals } = useMemo(() => {
    const grouped = STAGES.reduce<Record<Stage, Candidate[]>>((acc, s) => {
      acc[s] = [];
      return acc;
    }, {} as Record<Stage, Candidate[]>);

    for (const c of effectiveItems) {
      grouped[c.stage].push(c);
    }

    const totals = STAGES.reduce<Record<Stage, number>>((acc, s) => {
      acc[s] = grouped[s].length;
      return acc;
    }, {} as Record<Stage, number>);

    const capped = STAGES.reduce<Record<Stage, Candidate[]>>((acc, s) => {
      acc[s] = grouped[s].slice(0, 45);
      return acc;
    }, {} as Record<Stage, Candidate[]>);

    return { byStage: capped, stageTotals: totals };
  }, [effectiveItems]);

  const activeCandidate = useMemo(
    () => (activeId ? effectiveItems.find((c) => c.id === activeId) ?? null : null),
    [activeId, effectiveItems],
  );

  function resolveStageForOverId(overId: string): Stage | null {
    if ((STAGES as string[]).includes(overId)) return overId as Stage;
    const overCandidate = effectiveItems.find((c) => c.id === overId);
    return overCandidate ? overCandidate.stage : null;
  }

  function handleDragStart(event: DragStartEvent) {
    const id = String(event.active.id);
    const current = effectiveItems.find((c) => c.id === id);
    setActiveId(id);
    setDragStartStage(current?.stage ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const id = String(active.id);
    const nextStage = resolveStageForOverId(String(over.id));
    if (!nextStage) return;

    const current = effectiveItems.find((c) => c.id === id);
    if (!current || current.stage === nextStage) return;
    setStageOverrides((prev) => ({ ...prev, [id]: nextStage }));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const id = String(active.id);
    const startStage = dragStartStage;

    setActiveId(null);
    setDragStartStage(null);

    if (!over) {
      setStageOverrides((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      return;
    }

    const targetStage = resolveStageForOverId(String(over.id)) ?? stageOverrides[id];
    if (!targetStage || targetStage === startStage) {
      setStageOverrides((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      return;
    }

    setStageOverrides((prev) => ({ ...prev, [id]: targetStage }));
    updateStage.mutate(
      { id, stage: targetStage },
      {
        onSettled: () => {
          setStageOverrides((prev) => {
            const copy = { ...prev };
            delete copy[id];
            return copy;
          });
        },
      },
    );
  }

  return (
    <div className="board-page">
      <div className="board-toolbar">
        <div className="board-toolbar-left">
          <h1 className="display" style={{ fontSize: 20 }}>Pipeline</h1>
          <span className="board-total-pill mono">{effectiveItems.length} candidates</span>
        </div>

        <div className="board-toolbar-controls">
          <div className="search-wrap">
            <Search size={15} className="search-icon" />
            <input
              placeholder="Filter name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter pipeline by job"
            className="board-select"
            value={jobId}
            onChange={(e) => {
              const val = e.target.value;
              setJobId(val);
              setSearchParams(val ? { jobId: val } : {});
            }}
          >
            <option value="">All Jobs</option>
            {(jobsData?.items ?? []).map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>

          <Button onClick={() => setShowAdd(true)}>
            <Plus size={15} /> Add Candidate
          </Button>
        </div>
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={collisionStrategy}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="board-grid">
            {STAGES.map((stage) => (
              <KanbanColumn
                key={stage}
                stage={stage}
                items={byStage[stage]}
                totalCount={stageTotals[stage]}
                activeId={activeId}
                jobMap={jobMap}
              />
            ))}
          </div>

          <DragOverlay dropAnimation={DROP_ANIMATION}>
            {activeCandidate && (
              <div className="board-card board-card-overlay">
                <KanbanCardFace candidate={activeCandidate} jobTitle={jobMap.get(activeCandidate.jobId)} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      {showAdd && <CandidateModal defaultJobId={jobId} onClose={() => setShowAdd(false)} />}
    </div>
  );
}
