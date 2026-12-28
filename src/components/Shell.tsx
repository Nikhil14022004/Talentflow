import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Briefcase, Users, Kanban, ClipboardCheck, BarChart3, RotateCcw, Menu, X } from 'lucide-react';
import { resetAndSeed } from '../db/seed';
import { useToast } from './toastContext';
import './Shell.css';

const NAV_ITEMS = [
  { to: '/jobs', label: 'Jobs Board', icon: Briefcase },
  { to: '/candidates', label: 'Candidates', icon: Users },
  { to: '/board', label: 'Pipeline Kanban', icon: Kanban },
  { to: '/assessments', label: 'Assessments', icon: ClipboardCheck },
  { to: '/dashboard', label: 'Analytics', icon: BarChart3 },
];

function getRouteLabel(pathname: string): string {
  if (pathname.startsWith('/jobs/')) return 'Job Details';
  if (pathname.startsWith('/jobs')) return 'Jobs Board';
  if (pathname.startsWith('/candidates/')) return 'Candidate Profile';
  if (pathname.startsWith('/candidates')) return 'Candidates Directory';
  if (pathname.startsWith('/board')) return 'Pipeline Kanban';
  if (pathname.startsWith('/assessments')) return 'Assessments Studio';
  if (pathname.startsWith('/dashboard')) return 'Hiring Analytics';
  return 'TalentFlow';
}

/**
 * Purpose: Application shell with a collapsible left-hand sidebar toggled via a 3-line menu button.
 * Why needed: Provides familiar left-side navigation that users can open/close across all views.
 */
export default function Shell() {
  const qc = useQueryClient();
  const { notify } = useToast();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 860);
  const [resetting, setResetting] = useState(false);

  async function handleResetDemo() {
    if (resetting) return;
    setResetting(true);
    try {
      await resetAndSeed();
      await qc.invalidateQueries();
      notify({ title: 'Demo data reset', message: 'Re-seeded 25 jobs, 1,000 candidates, and 3 assessments.', tone: 'success' });
    } catch {
      notify({ title: 'Reset failed', message: 'Could not re-seed local IndexedDB.', tone: 'error' });
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="shell">
      <div
        className={`shell-backdrop${sidebarOpen ? ' visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />

      <aside className={`shell-sidebar${sidebarOpen ? '' : ' is-closed'}`} aria-hidden={!sidebarOpen}>
        <div className="shell-brand">
          <div className="shell-brand-left">
            <span className="shell-brand-mark" aria-hidden>TF</span>
            <span className="display" style={{ fontSize: 16 }}>TalentFlow</span>
          </div>
          <button
            type="button"
            className="shell-menu-btn"
            style={{ width: 26, height: 26, border: 'none' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={15} />
          </button>
        </div>

        <div className="shell-nav-label">Workspace</div>
        <nav className="shell-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => { if (window.innerWidth <= 860) setSidebarOpen(false); }}
              className={({ isActive }) => `shell-link${isActive ? ' active' : ''}`}
            >
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="shell-sidebar-footer">
          <button type="button" className="shell-reset-btn" onClick={handleResetDemo} disabled={resetting}>
            <RotateCcw size={13} />
            <span>{resetting ? 'Resetting…' : 'Reset Demo Data'}</span>
          </button>
        </div>
      </aside>

      <div className="shell-body">
        <header className="shell-topbar">
          <div className="shell-topbar-left">
            <button
              type="button"
              className="shell-menu-btn"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            >
              <Menu size={16} />
            </button>
            <span className="shell-crumb">{getRouteLabel(pathname)}</span>
          </div>
        </header>

        <main className="shell-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
