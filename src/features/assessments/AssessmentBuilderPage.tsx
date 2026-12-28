import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Save, CheckCircle2 } from 'lucide-react';
import { Button, Card, ListSkeleton } from '../../components/ui';
import { useToast } from '../../components/toastContext';
import { useAllJobs } from '../jobs/hooks';
import { useCandidates } from '../candidates/hooks';
import { useAssessment, useAssessmentResponses, useSaveAssessment, useSubmitAssessment } from './hooks';
import { validateAssessmentDraft } from './validation';
import FormRenderer from './FormRenderer';
import QuestionEditorCard from './QuestionEditorCard';
import type { Question, Section } from '../../types/models';
import './assessments.css';

function blankQuestion(): Question {
  return { id: crypto.randomUUID(), type: 'short-text', label: '', required: false };
}

function pruneOrphanShowIf(sections: Section[]): Section[] {
  const validIds = new Set(sections.flatMap((s) => s.questions.map((q) => q.id)));
  return sections.map((s) => ({
    ...s,
    questions: s.questions.map((q) =>
      q.showIf && !validIds.has(q.showIf.questionId) ? { ...q, showIf: undefined } : q,
    ),
  }));
}

/**
 * Purpose: Split-pane Assessment Builder, Live Preview runtime, and Saved Responses viewer.
 * Why needed: Lets HR author job assessments, test conditional logic live, and store submissions locally.
 */
export default function AssessmentBuilderPage() {
  const { jobId = '' } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();

  const { data: jobsData } = useAllJobs();
  const { data: candidatesData } = useCandidates('', jobId);
  const { data: existing, isLoading } = useAssessment(jobId);
  const { data: responses } = useAssessmentResponses(jobId);
  const save = useSaveAssessment(jobId);
  const submit = useSubmitAssessment(jobId);

  const [title, setTitle] = useState('Untitled Assessment');
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState('preview-test-candidate');
  const hydratedJobRef = useRef<string>('');

  useEffect(() => {
    if (isLoading) return;
    if (existing) {
      setTitle(existing.title);
      setSections(existing.sections);
      hydratedJobRef.current = jobId;
    } else if (hydratedJobRef.current !== jobId) {
      const currentJob = (jobsData?.items ?? []).find((j) => j.id === jobId);
      setTitle(currentJob ? `${currentJob.title} Assessment` : 'Untitled Assessment');
      setSections([]);
      hydratedJobRef.current = jobId;
    }
  }, [existing, isLoading, jobId, jobsData]);

  const allQuestions = sections.flatMap((s) => s.questions);
  const jobCandidates = candidatesData?.items ?? [];

  function addSection() {
    setSections((prev) => [...prev, { id: crypto.randomUUID(), title: `Section ${prev.length + 1}`, questions: [] }]);
  }
  function removeSection(id: string) {
    setSections((prev) => pruneOrphanShowIf(prev.filter((s) => s.id !== id)));
  }
  function updateSection(id: string, patch: Partial<Section>) {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }
  function addQuestion(sectionId: string) {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, questions: [...s.questions, blankQuestion()] } : s)),
    );
  }
  function updateQuestion(sectionId: string, qId: string, patch: Partial<Question>) {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId
          ? { ...s, questions: s.questions.map((q) => (q.id === qId ? { ...q, ...patch } : q)) }
          : s,
      ),
    );
  }
  function removeQuestion(sectionId: string, qId: string) {
    setSections((prev) =>
      pruneOrphanShowIf(
        prev.map((s) => (s.id === sectionId ? { ...s, questions: s.questions.filter((q) => q.id !== qId) } : s)),
      ),
    );
  }

  function handleSave() {
    const error = validateAssessmentDraft(title, sections);
    if (error) {
      notify({ title: 'Validation error', message: error, tone: 'error' });
      return;
    }
    save.mutate({ title: title.trim(), sections });
  }

  if (isLoading) return <ListSkeleton rows={4} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 10, flexShrink: 0 }}>
        <Link to={`/jobs/${jobId}`} className="back-link" style={{ marginBottom: 0 }}>
          <ArrowLeft size={14} /> Back to Job
        </Link>
        <select
          aria-label="Switch job assessment"
          className="job-switcher"
          value={jobId}
          onChange={(e) => navigate(`/assessments/${e.target.value}`)}
        >
          {(jobsData?.items ?? []).map((j) => (
            <option key={j.id} value={j.id}>Job: {j.title}</option>
          ))}
        </select>
      </div>

      <div className="page-head">
        <input
          className="assessment-title-input display"
          aria-label="Assessment title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Button onClick={handleSave} disabled={save.isPending}>
          <Save size={15} /> {save.isPending ? 'Saving…' : 'Save Assessment'}
        </Button>
      </div>

      <div className="builder-grid" style={{ flex: 1, minHeight: 0 }}>
        <div className="builder-col">
          {sections.map((section) => (
            <Card key={section.id} style={{ padding: 16, marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                <input
                  value={section.title}
                  onChange={(e) => updateSection(section.id, { title: e.target.value })}
                  style={{ flex: 1, fontWeight: 700, border: '1px solid var(--line-strong)', borderRadius: 7, padding: '6px 10px' }}
                />
                <button className="icon-btn" onClick={() => removeSection(section.id)} aria-label="Remove section">
                  <Trash2 size={15} />
                </button>
              </div>

              {section.questions.map((q) => (
                <QuestionEditorCard
                  key={q.id}
                  question={q}
                  allQuestions={allQuestions}
                  onUpdate={(patch) => updateQuestion(section.id, q.id, patch)}
                  onRemove={() => removeQuestion(section.id, q.id)}
                />
              ))}

              <Button variant="ghost" size="sm" onClick={() => addQuestion(section.id)}>
                <Plus size={14} /> Add Question
              </Button>
            </Card>
          ))}
          <Button variant="ghost" onClick={addSection}>
            <Plus size={15} /> Add Section
          </Button>
        </div>

        <div className="preview-pane builder-col">
          <Card style={{ padding: 20, marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
              <p className="eyebrow" style={{ margin: 0 }}>Live Preview & Runtime</p>
              <select
                aria-label="Select candidate submitting response"
                className="runtime-candidate-select"
                value={selectedCandidateId}
                onChange={(e) => setSelectedCandidateId(e.target.value)}
              >
                <option value="preview-test-candidate">Candidate: Preview Test</option>
                {jobCandidates.slice(0, 30).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <h2 className="display" style={{ fontSize: 19, marginBottom: 16 }}>{title}</h2>
            {sections.length === 0 ? (
              <p style={{ color: 'var(--ink-faint)', fontSize: 13 }}>Add a section on the left to preview and test this form.</p>
            ) : (
              <FormRenderer
                sections={sections}
                isSubmitting={submit.isPending}
                onSubmit={async (answers) => {
                  await submit.mutateAsync({ candidateId: selectedCandidateId, answers });
                }}
              />
            )}
          </Card>

          <Card style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 className="display" style={{ fontSize: 15 }}>Saved Submissions</h3>
              <span className="mono" style={{ fontSize: 12, color: 'var(--ink-faint)' }}>
                {responses?.length ?? 0} total
              </span>
            </div>
            {(!responses || responses.length === 0) ? (
              <p style={{ fontSize: 12.5, color: 'var(--ink-faint)', margin: 0 }}>
                Submit the live form above to persist a candidate response locally.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {responses.slice(0, 6).map((r) => {
                  const candidateName = jobCandidates.find((c) => c.id === r.candidateId)?.name ?? r.candidateId;
                  return (
                    <div key={r.id} className="response-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <CheckCircle2 size={14} style={{ color: 'var(--jade)' }} />
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{candidateName}</span>
                      </div>
                      <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-faint)' }}>
                        {Object.keys(r.answers).length} answers · {new Date(r.submittedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
