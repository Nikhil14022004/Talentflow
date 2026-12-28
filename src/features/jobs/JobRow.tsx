import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Link } from 'react-router-dom';
import { GripVertical, ClipboardList, Archive, ArchiveRestore, Pencil } from 'lucide-react';
import { Badge, Button } from '../../components/ui';
import type { Job } from '../../db/dexie';

/**
 * Purpose: Pure visual body of a job card shared between sortable rows and DragOverlay.
 * Why needed: Prevents layout jumps when dragging jobs to reprioritize order.
 */
export function JobRowContent({
  job,
  reorderDisabled,
  dragProps,
  onEdit,
  onToggleArchive,
}: {
  job: Job;
  reorderDisabled?: boolean;
  dragProps?: Record<string, unknown>;
  onEdit?: () => void;
  onToggleArchive?: () => void;
}) {
  return (
    <>
      <button
        type="button"
        className="job-drag"
        {...dragProps}
        disabled={reorderDisabled}
        title={reorderDisabled ? 'Switch sort to Custom Order to drag-reorder' : 'Drag to reorder'}
        aria-label="Reorder job"
      >
        <GripVertical size={16} />
      </button>
      <div className="job-row-main">
        <div className="job-row-head">
          <Link to={`/jobs/${job.id}`} className="job-title display">{job.title}</Link>
          <Badge tone={job.status === 'active' ? 'jade' : 'default'}>{job.status}</Badge>
          <span className="job-slug mono">/{job.slug}</span>
        </div>
        <div className="job-row-meta">
          <span>{job.company || 'Internal Team'}</span>
          <span>·</span>
          <span>{job.location || 'Remote'}</span>
          {job.salary && (
            <>
              <span>·</span>
              <span>{job.salary}</span>
            </>
          )}
        </div>
        <div className="job-row-tags">
          {job.tags.map((t) => <span key={t} className="job-tag">{t}</span>)}
        </div>
      </div>
      <div className="job-row-actions">
        <Link to={`/assessments/${job.id}`}>
          <Button variant="ghost" size="sm">
            <ClipboardList size={13} /> Assessment
          </Button>
        </Link>
        {onToggleArchive && (
          <Button variant="ghost" size="sm" onClick={onToggleArchive}>
            {job.status === 'active' ? <Archive size={13} /> : <ArchiveRestore size={13} />}
            {job.status === 'active' ? 'Archive' : 'Unarchive'}
          </Button>
        )}
        {onEdit && (
          <Button variant="ghost" size="sm" onClick={onEdit}>
            <Pencil size={13} /> Edit
          </Button>
        )}
      </div>
    </>
  );
}

/**
 * Purpose: Sortable job card row with smooth 200ms transform transitions.
 * Why needed: Enables fluid drag-and-drop prioritization on the Jobs Board.
 */
export default function JobRow({
  job,
  reorderDisabled,
  onEdit,
  onToggleArchive,
}: {
  job: Job;
  reorderDisabled?: boolean;
  onEdit: () => void;
  onToggleArchive: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: job.id,
    disabled: reorderDisabled,
    transition: { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div ref={setNodeRef} style={style} className={`job-row${isDragging ? ' dragging' : ''}`}>
      <JobRowContent
        job={job}
        reorderDisabled={reorderDisabled}
        dragProps={{ ...attributes, ...listeners }}
        onEdit={onEdit}
        onToggleArchive={onToggleArchive}
      />
    </div>
  );
}
