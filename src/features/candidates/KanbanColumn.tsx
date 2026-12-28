import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useNavigate } from 'react-router-dom';
import type { Candidate, Stage } from '../../types/models';
import { getAvatarColors } from './avatar';
import { stageLabel } from './stageMeta';

/**
 * Purpose: Visual card face shared by Kanban column items and DragOverlay.
 * Why needed: Keeps lifted overlay cards identical in geometry while dragging across stages.
 */
export function KanbanCardFace({ candidate, jobTitle }: { candidate: Candidate; jobTitle?: string }) {
  const colors = getAvatarColors(candidate.name);
  return (
    <>
      <div className="board-card-header">
        <span className="board-card-avatar" style={{ background: colors.bg, color: colors.fg }}>
          {candidate.name.slice(0, 2).toUpperCase()}
        </span>
        <div className="board-card-name" title={candidate.name}>{candidate.name}</div>
      </div>
      {jobTitle && <div className="board-card-job" title={jobTitle}>{jobTitle}</div>}
      <div className="board-card-email" title={candidate.email}>{candidate.email}</div>
    </>
  );
}

function SortableCard({
  candidate,
  jobTitle,
  isHiddenSource,
}: {
  candidate: Candidate;
  jobTitle?: string;
  isHiddenSource: boolean;
}) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: candidate.id,
    transition: { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`board-card${isDragging || isHiddenSource ? ' is-placeholder' : ''}`}
      onClick={() => {
        if (!isDragging) navigate(`/candidates/${candidate.id}`);
      }}
    >
      <KanbanCardFace candidate={candidate} jobTitle={jobTitle} />
    </div>
  );
}

/**
 * Purpose: Tinted droppable & sortable Kanban stage column.
 * Why needed: Enables smooth multi-column drag transfers and displays column totals on one screen.
 */
export default function KanbanColumn({
  stage,
  items,
  totalCount,
  activeId,
  jobMap,
}: {
  stage: Stage;
  items: Candidate[];
  totalCount: number;
  activeId: string | null;
  jobMap: Map<string, string>;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });

  return (
    <section className={`board-col board-col-${stage}${isOver ? ' col-over' : ''}`} aria-label={stageLabel(stage)}>
      <header className="board-col-head">
        <div className="board-col-title-wrap">
          <span className={`stage-dot stage-dot-${stage}`} aria-hidden />
          <span className="board-col-title">{stageLabel(stage)}</span>
        </div>
        <span className="board-col-count mono">{totalCount}</span>
      </header>

      <SortableContext items={items.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className={`board-col-body${isOver ? ' drag-over' : ''}`}>
          {items.map((c) => (
            <SortableCard
              key={c.id}
              candidate={c}
              jobTitle={jobMap.get(c.jobId)}
              isHiddenSource={activeId === c.id}
            />
          ))}
          {items.length === 0 && (
            <div className="board-empty-drop">Drop candidate here</div>
          )}
          {totalCount > items.length && (
            <div style={{ fontSize: 11, color: 'var(--ink-faint)', textAlign: 'center', padding: '4px 0' }}>
              Showing {items.length} of {totalCount}
            </div>
          )}
        </div>
      </SortableContext>
    </section>
  );
}
