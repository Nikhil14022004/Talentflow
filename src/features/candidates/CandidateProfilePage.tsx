import { useParams, Link } from 'react-router-dom';
import { useState } from 'react';
import { ArrowLeft, Briefcase, ClipboardCheck } from 'lucide-react';
import { Card, Badge, Button, ListSkeleton } from '../../components/ui';
import { useJob } from '../jobs/hooks';
import {
  useCandidate,
  useTimeline,
  useNotes,
  useAddNote,
  useUpdateCandidateStage,
  useCandidateSubmissions,
} from './hooks';
import { STAGES, stageLabel, stageTone } from './stageMeta';
import type { Stage } from '../../db/dexie';
import './candidates.css';

const MENTIONABLE = ['PriyaSharma', 'RahulNair', 'SanaKapoor', 'ArjunMehta', 'MeeraIyer'];

function renderMentions(text: string) {
  const parts = text.split(/(@\w+)/g);
  return parts.map((part, i) =>
    part.startsWith('@') ? <span key={i} className="mention">{part}</span> : <span key={i}>{part}</span>,
  );
}

/**
 * Purpose: Candidate profile page (`/candidates/:id`) with stage control, timeline, notes, and submissions.
 * Why needed: Centralizes status history, `@mention` notes, and direct stage transitions.
 */
export default function CandidateProfilePage() {
  const { id } = useParams();
  const { data: candidate, isLoading } = useCandidate(id ?? '');
  const { data: job } = useJob(candidate?.jobId ?? '');
  const { data: timeline } = useTimeline(id ?? '');
  const { data: notes } = useNotes(id ?? '');
  const { data: submissions } = useCandidateSubmissions(id ?? '');

  const addNote = useAddNote(id ?? '');
  const updateStage = useUpdateCandidateStage();

  const [draft, setDraft] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  if (isLoading) return <ListSkeleton rows={3} />;
  if (!candidate) return <p style={{ color: 'var(--rust)' }}>Candidate not found.</p>;

  const lastWord = draft.split(/\s/).pop() || '';
  const mentionQuery = lastWord.startsWith('@') ? lastWord.slice(1).toLowerCase() : null;
  const suggestions = mentionQuery !== null ? MENTIONABLE.filter((m) => m.toLowerCase().startsWith(mentionQuery)) : [];

  function insertMention(name: string) {
    const words = draft.split(/\s/);
    words[words.length - 1] = `@${name}`;
    setDraft(words.join(' ') + ' ');
    setShowSuggestions(false);
  }

  return (
    <div className="profile-scroll">
      <div style={{ maxWidth: 920 }}>
      <Link to="/candidates" className="back-link">
        <ArrowLeft size={14} /> Back to Candidates
      </Link>

      <Card style={{ padding: 22, marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div className="profile-avatar">{candidate.name.slice(0, 2).toUpperCase()}</div>
            <div>
              <h1 className="display" style={{ fontSize: 24 }}>{candidate.name}</h1>
              <p className="mono" style={{ color: 'var(--ink-soft)', fontSize: 13, margin: '3px 0 0' }}>{candidate.email}</p>
              {job && (
                <Link to={`/jobs/${job.id}`} className="profile-job-link">
                  <Briefcase size={13} /> Applied for: <strong>{job.title}</strong>
                </Link>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Badge tone={stageTone(candidate.stage)}>{stageLabel(candidate.stage)}</Badge>
            <select
              aria-label="Move candidate stage"
              className="stage-select"
              value={candidate.stage}
              disabled={updateStage.isPending}
              onChange={(e) => updateStage.mutate({ id: candidate.id, stage: e.target.value as Stage })}
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>Move to: {stageLabel(s)}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <div className="profile-grid">
        <Card style={{ padding: 20 }}>
          <h2 className="display" style={{ fontSize: 17, marginBottom: 16 }}>Status Timeline</h2>
          <div className="timeline">
            {(timeline ?? []).map((t) => (
              <div key={t.id} className="timeline-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Badge tone={stageTone(t.stage)}>{stageLabel(t.stage)}</Badge>
                  {t.note && <span style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>{t.note}</span>}
                </div>
                <p style={{ fontSize: 12, color: 'var(--ink-faint)', margin: '4px 0 0' }}>
                  {new Date(t.at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Card style={{ padding: 20 }}>
            <h2 className="display" style={{ fontSize: 17, marginBottom: 12 }}>Team Notes (@mentions)</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              {(notes ?? []).map((n) => (
                <div key={n.id} className="note-item">
                  <p style={{ fontSize: 13.5, margin: 0 }}>{renderMentions(n.text)}</p>
                  <p style={{ fontSize: 11, color: 'var(--ink-faint)', margin: '4px 0 0' }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
              {(!notes || notes.length === 0) && (
                <p style={{ color: 'var(--ink-faint)', fontSize: 13, margin: 0 }}>No notes attached yet.</p>
              )}
            </div>

            <div style={{ position: 'relative' }}>
              <textarea
                rows={3}
                className="note-textarea"
                placeholder="Write a note… type @ to mention a teammate"
                value={draft}
                onChange={(e) => { setDraft(e.target.value); setShowSuggestions(true); }}
              />
              {showSuggestions && suggestions.length > 0 && (
                <div className="mention-suggestions">
                  {suggestions.map((s) => (
                    <button key={s} onClick={() => insertMention(s)} type="button">@{s}</button>
                  ))}
                </div>
              )}
            </div>
            <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="sm"
                disabled={!draft.trim() || addNote.isPending}
                onClick={() => { addNote.mutate(draft.trim()); setDraft(''); }}
              >
                {addNote.isPending ? 'Saving…' : 'Add Note'}
              </Button>
            </div>
          </Card>

          <Card style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 className="display" style={{ fontSize: 17 }}>Assessment Submissions</h2>
              {job && (
                <Link to={`/assessments/${job.id}`} style={{ fontSize: 12.5, color: 'var(--accent)', fontWeight: 600 }}>
                  <ClipboardCheck size={13} style={{ verticalAlign: -2 }} /> Open Assessment
                </Link>
              )}
            </div>
            {(!submissions || submissions.length === 0) ? (
              <p style={{ fontSize: 13, color: 'var(--ink-faint)', margin: 0 }}>No assessment responses recorded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {submissions.map((sub) => (
                  <div key={sub.id} className="submission-pill">
                    <span className="mono" style={{ fontSize: 12 }}>
                      {Object.keys(sub.answers).length} answers recorded
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--ink-faint)' }}>
                      {new Date(sub.submittedAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
    </div>
  );
}
