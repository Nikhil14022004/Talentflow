import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { api } from '../../lib/api';
import { Card, ListSkeleton } from '../../components/ui';
import type { AnalyticsSummary } from '../../types/models';
import './dashboard.css';

/**
 * Purpose: Compact single-screen analytics view summarizing jobs, tags, and candidate funnel via MSW.
 * Why needed: Gives HR an instant pipeline snapshot routed cleanly through `/api/analytics`.
 */
export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => api.get<AnalyticsSummary>('/api/analytics'),
  });

  if (isLoading || !data) return <ListSkeleton rows={4} />;

  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
      <h1 className="display page-title" style={{ marginBottom: 14 }}>
        <TrendingUp size={22} style={{ color: 'var(--accent)' }} /> Analytics
      </h1>

      <div className="stat-grid">
        <Card className="stat-card"><span className="stat-label">Active Jobs</span><span className="stat-value">{data.activeJobs}</span></Card>
        <Card className="stat-card"><span className="stat-label">Archived Jobs</span><span className="stat-value">{data.archivedJobs}</span></Card>
        <Card className="stat-card"><span className="stat-label">Total Candidates</span><span className="stat-value">{data.totalCandidates}</span></Card>
        <Card className="stat-card"><span className="stat-label">Skill Tags</span><span className="stat-value">{data.totalTags}</span></Card>
      </div>

      <div className="chart-grid">
        <Card style={{ padding: 16 }}>
          <h3 className="display" style={{ fontSize: 15, marginBottom: 10 }}>Jobs by Tag</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.jobsByTag}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="tag" fontSize={11} />
              <YAxis fontSize={11} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ padding: 16 }}>
          <h3 className="display" style={{ fontSize: 15, marginBottom: 10 }}>Candidate Pipeline</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.pipeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="stage" fontSize={11} />
              <YAxis fontSize={11} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="var(--blue)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ padding: 16, gridColumn: '1 / -1' }}>
          <h3 className="display" style={{ fontSize: 15, marginBottom: 10 }}>Top Jobs by Candidate Volume</h3>
          <ResponsiveContainer width="100%" height={175}>
            <BarChart data={data.topJobs} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis type="number" fontSize={11} allowDecimals={false} />
              <YAxis type="category" dataKey="title" fontSize={11} width={145} />
              <Tooltip />
              <Bar dataKey="count" fill="var(--gold)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
