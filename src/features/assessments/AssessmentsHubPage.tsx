import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, ArrowRight } from 'lucide-react';
import { useAllJobs } from '../jobs/hooks';
import { useAllAssessments } from './hooks';
import { Badge, Button, Card, ListSkeleton } from '../../components/ui';
import type { Assessment } from '../../types/models';
import './assessments.css';

/**
 * Purpose: Top-level `/assessments` directory listing all jobs and their assessment status.
 * Why needed: Fetches assessments through MSW so users can jump straight into any job's studio.
 */
export default function AssessmentsHubPage() {
  const { data: jobsData, isLoading: jobsLoading } = useAllJobs();
  const { data: assessments, isLoading: assessmentsLoading } = useAllAssessments();

  const assessmentMap = useMemo(() => {
    const map = new Map<string, Assessment>();
    (assessments ?? []).forEach((a) => map.set(a.jobId, a));
    return map;
  }, [assessments]);

  const jobs = jobsData?.items ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="page-head">
        <div>
          <h1 className="display page-title">
            <ClipboardCheck size={22} style={{ color: 'var(--accent)' }} /> Assessments Studio
          </h1>
          <p className="page-sub">Build job-specific forms, test conditional rules live, and inspect responses.</p>
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
        {jobsLoading || assessmentsLoading ? (
          <ListSkeleton rows={5} />
        ) : (
          <div className="assessment-hub-grid">
            {jobs.map((job) => {
              const existing = assessmentMap.get(job.id);
              const qCount = existing
                ? existing.sections.reduce((sum, s) => sum + s.questions.length, 0)
                : 0;
              return (
                <Card key={job.id} style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <h2 className="display" style={{ fontSize: 16 }}>{job.title}</h2>
                    <Badge tone={existing ? 'jade' : 'default'}>
                      {existing ? `${qCount} Qs` : 'Not configured'}
                    </Badge>
                  </div>
                  <p style={{ fontSize: 12.5, color: 'var(--ink-soft)', margin: 0 }}>
                    {existing ? existing.title : 'Create sections, validation rules, and conditional questions.'}
                  </p>
                  <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                    <Link to={`/assessments/${job.id}`}>
                      <Button variant={existing ? 'ghost' : 'primary'} size="sm">
                        {existing ? 'Open Studio' : 'Create Assessment'} <ArrowRight size={14} />
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
