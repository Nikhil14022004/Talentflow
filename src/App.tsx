import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Shell from './components/Shell';
import { ListSkeleton } from './components/ui';

const JobsPage = lazy(() => import('./features/jobs/JobsPage'));
const JobDetailPage = lazy(() => import('./features/jobs/JobDetailPage'));
const CandidatesPage = lazy(() => import('./features/candidates/CandidatesPage'));
const CandidateProfilePage = lazy(() => import('./features/candidates/CandidateProfilePage'));
const BoardPage = lazy(() => import('./features/candidates/BoardPage'));
const AssessmentsHubPage = lazy(() => import('./features/assessments/AssessmentsHubPage'));
const AssessmentBuilderPage = lazy(() => import('./features/assessments/AssessmentBuilderPage'));
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'));

/**
 * Purpose: Central route table with route-level code splitting for faster initial bundle load.
 * Why needed: Supports deep links (`/jobs/:jobId`, `/candidates/:id`, `/assessments/:jobId`) cleanly.
 */
export default function App() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}><ListSkeleton rows={5} /></div>}>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Navigate to="/jobs" replace />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:jobId" element={<JobDetailPage />} />
          <Route path="/jobs/:jobId/assessment" element={<AssessmentBuilderPage />} />
          <Route path="/candidates" element={<CandidatesPage />} />
          <Route path="/candidates/:id" element={<CandidateProfilePage />} />
          <Route path="/board" element={<BoardPage />} />
          <Route path="/assessments" element={<AssessmentsHubPage />} />
          <Route path="/assessments/:jobId" element={<AssessmentBuilderPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
