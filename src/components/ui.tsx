import { useEffect, type ReactNode, type CSSProperties } from 'react';
import './ui.css';

export type BadgeTone = 'default' | 'jade' | 'rust' | 'gold' | 'blue' | 'accent';

/**
 * Purpose: Elevated white container surface with border and subtle shadow.
 * Why needed: Provides consistent visual framing across pages and panels.
 */
export function Card({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`card ${className}`} style={style}>{children}</div>;
}

/**
 * Purpose: Standardized interactive button supporting primary, ghost, and danger variants.
 * Why needed: Ensures accessible focus states and consistent sizing across all flows.
 */
export function Button({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
  disabled,
  size = 'md',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  type?: 'button' | 'submit';
  disabled?: boolean;
  size?: 'sm' | 'md';
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`btn btn-${variant} btn-${size}`}>
      {children}
    </button>
  );
}

/**
 * Purpose: Semantic status pill for job status and candidate pipeline stages.
 * Why needed: Communicates status at a glance using consistent design-system colors.
 */
export function Badge({ children, tone = 'default' }: { children: ReactNode; tone?: BadgeTone }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

/**
 * Purpose: Accessible backdrop-blurred dialog wrapper with click-outside dismissal.
 * Why needed: Hosts create/edit forms without navigating away from list context.
 */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="display" style={{ fontSize: 18 }}>{title}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

/**
 * Purpose: Labeled form field wrapper displaying inline validation messages.
 * Why needed: Standardizes form layout and error presentation across modals.
 */
export function Field({ label, children, error }: { label: string; children: ReactNode; error?: string }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

/**
 * Purpose: Dashed empty-state placeholder for filtered or unpopulated lists.
 * Why needed: Guides users when filters return zero items instead of showing blank space.
 */
export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="empty-state">
      <p className="display" style={{ fontSize: 17 }}>{title}</p>
      {hint && <p style={{ color: 'var(--ink-faint)', fontSize: 13, margin: 0 }}>{hint}</p>}
    </div>
  );
}

/**
 * Purpose: Animated skeleton list placeholder while simulated network latency resolves.
 * Why needed: Improves perceived responsiveness during 200–1200ms MSW delays.
 */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="skeleton-line" style={{ width: `${52 + (i % 3) * 14}%`, height: 16 }} />
          <div className="skeleton-line" style={{ width: '36%', height: 12 }} />
        </div>
      ))}
    </div>
  );
}
