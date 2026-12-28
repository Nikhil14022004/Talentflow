import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ClipboardList, Users, Pencil, Archive, ArchiveRestore } from 'lucide-react';
import { useJob, useUpdateJob } from './hooks';
import { useCandidates } from '../candidates/hooks';
import { STAGES, stageLabel, stageTone } from '../candidates/stageMeta';
import { Card, Badge, Button, ListSkeleton } from '../../components/ui';
import JobModal from './JobModal';
import './jobs.css';

/**
 * Purpose: Deep-linkable job detail view (`/jobs/:jobId`) with pipeline breakdown and actions.
 * Why needed: Lets recruiters inspect a job's candidates, manage its assessment, or edit/archive it directly.
 */
export default function JobDetailPage() {
  const { jobId } = useParams();
  const { data: job, isLoading, error } = useJob(jobId ?? '');
  const { data: candidatesData } = useCandidates('', jobId ?? '');
  const updateJob = useUpdateJob();
  const [editing, setEditing] = useState(false);

  if (isLoading) return <ListSkeleton rows={2} />;
  if (error || !job) return <p style={{ color: 'var(--rust)' }}>Job not found.</p>;

  const jobCandidates = candidatesData?.items ?? [];

  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
      <div style={{ maxWidth: 860 }}>
      <Link to="/jobs" className="back-link">
        <ArrowLeft size={14} /> Back to Jobs Board
      </Link>

      <Card style={{ padding: 24, marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="display" style={{ fontSize: 26 }}>{job.title}</h1>
              <Badge tone={job.status === 'active' ? 'jade' : 'default'}>{job.status}</Badge>
            </div>
            <p style={{ color: 'var(--ink-soft)', marginTop: 6 }}>
              {job.company || 'Internal Team'} · {job.location || 'Remote'}
              {job.salary ? ` · ${job.salary}` : ''}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Pencil size={14} /> Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                updateJob.mutate({ id: job.id, patch: { status: job.status === 'active' ? 'archived' : 'active' } })
              }
            >
              {job.status === 'active' ? <Archive size={14} /> : <ArchiveRestore size={14} />}
              {job.status === 'active' ? 'Archive' : 'Unarchive'}
            </Button>
          </div>
        </div>

        <div className="job-row-tags" style={{ marginTop: 14 }}>
          {job.tags.map((t) => <span key={t} className="job-tag">#{t}</span>)}
        </div>

        <p className="mono" style={{ fontSize: 12, color: 'var(--ink-faint)', marginTop: 14 }}>
          Route: /jobs/{job.id} · Slug: /{job.slug}
        </p>

        <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to={`/assessments/${job.id}`}>
            <Button><ClipboardList size={15} /> Open Assessment Studio</Button>
          </Link>
          <Link to={`/board?jobId=${job.id}`}>
            <Button variant="ghost"><Users size={15} /> View Job Pipeline ({jobCandidates.length})</Button>
          </Link>
        </div>
      </Card>

      <Card style={{ padding: 22 }}>
        <h2 className="display" style={{ fontSize: 17, marginBottom: 14 }}>Candidate Stage Breakdown</h2>
        <div className="job-stage-grid">
          {STAGES.map((stage) => {
            const count = candidatesData?.stageCounts?.[stage] ?? 0;
            return (
              <div key={stage} className="job-stage-tile">
                <Badge tone={stageTone(stage)}>{stageLabel(stage)}</Badge>
                <span className="display" style={{ fontSize: 22, marginTop: 6 }}>{count}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {editing && <JobModal job={job} onClose={() => setEditing(false)} />}
      </div>
    </div>
  );
}
