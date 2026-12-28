import { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import type { Section, Question } from '../../types/models';
import { isQuestionVisible, validateQuestionAnswer } from './validation';
import { Button } from '../../components/ui';
import './assessments.css';

function QuestionField({
  q,
  value,
  onChange,
  error,
}: {
  q: Question;
  value: unknown;
  onChange: (v: unknown) => void;
  error?: string | null;
}) {
  return (
    <div className="qf">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <label className="qf-label">
          {q.label || '(Untitled question)'}
          {q.required && <span className="qf-required"> *</span>}
        </label>
        {q.showIf && <span className="qf-cond-tag">Conditional</span>}
      </div>

      {q.type === 'short-text' && (
        <input
          value={(value as string) || ''}
          placeholder={q.maxLength ? `Up to ${q.maxLength} characters…` : 'Short answer…'}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {q.type === 'long-text' && (
        <textarea
          rows={3}
          value={(value as string) || ''}
          placeholder={q.maxLength ? `Up to ${q.maxLength} characters…` : 'Detailed answer…'}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {q.type === 'numeric' && (
        <input
          type="number"
          min={q.min}
          max={q.max}
          placeholder={q.min !== undefined || q.max !== undefined ? `Range: ${q.min ?? '−∞'} to ${q.max ?? '∞'}` : 'Enter number…'}
          value={(value as number) ?? ''}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
      )}

      {q.type === 'single-choice' && (
        <div className="qf-options">
          {(q.options ?? []).map((opt) => (
            <label key={opt} className="qf-option">
              <input type="radio" name={q.id} checked={value === opt} onChange={() => onChange(opt)} />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      )}

      {q.type === 'multi-choice' && (
        <div className="qf-options">
          {(q.options ?? []).map((opt) => {
            const arr = (value as string[]) || [];
            return (
              <label key={opt} className="qf-option">
                <input
                  type="checkbox"
                  checked={arr.includes(opt)}
                  onChange={(e) => onChange(e.target.checked ? [...arr, opt] : arr.filter((o) => o !== opt))}
                />
                <span>{opt}</span>
              </label>
            );
          })}
        </div>
      )}

      {q.type === 'file-upload' && (
        <label className="qf-file-stub">
          <UploadCloud size={16} />
          <span>{typeof value === 'string' && value ? `Selected: ${value}` : 'Choose file (upload stub)'}</span>
          <input
            type="file"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              onChange(f ? `${f.name.slice(0, 80)} (${Math.max(1, Math.round(f.size / 1024))} KB)` : '');
            }}
          />
        </label>
      )}

      {error && <span className="qf-error">{error}</span>}
    </div>
  );
}

/**
 * Purpose: Shared fillable assessment runtime used by both Live Preview and candidate submission.
 * Why needed: Ensures conditional visibility (`showIf`) and validation rules stay identical across preview and runtime.
 */
export default function FormRenderer({
  sections,
  onSubmit,
  submitLabel = 'Submit Assessment',
  isSubmitting = false,
}: {
  sections: Section[];
  onSubmit?: (answers: Record<string, unknown>) => Promise<void> | void;
  submitLabel?: string;
  isSubmitting?: boolean;
}) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const allQuestions = sections.flatMap((s) => s.questions);

  async function handleSubmit() {
    const nextErrors: Record<string, string | null> = {};
    const visibleAnswers: Record<string, unknown> = {};
    let hasError = false;

    for (const q of allQuestions) {
      if (!isQuestionVisible(q, values)) continue;
      visibleAnswers[q.id] = values[q.id];
      const err = validateQuestionAnswer(q, values[q.id]);
      nextErrors[q.id] = err;
      if (err) hasError = true;
    }

    setErrors(nextErrors);
    if (hasError || !onSubmit) return;

    await onSubmit(visibleAnswers);
    setValues({});
    setErrors({});
  }

  return (
    <div>
      {sections.map((section) => {
        const visibleQuestions = section.questions.filter((q) => isQuestionVisible(q, values));
        if (visibleQuestions.length === 0) return null;
        return (
          <div key={section.id} className="section-block">
            <h3 className="display" style={{ fontSize: 15.5, marginBottom: 12 }}>{section.title}</h3>
            {visibleQuestions.map((q) => (
              <QuestionField
                key={q.id}
                q={q}
                value={values[q.id]}
                error={errors[q.id]}
                onChange={(v) => {
                  setValues((prev) => ({ ...prev, [q.id]: v }));
                  if (errors[q.id]) setErrors((prev) => ({ ...prev, [q.id]: null }));
                }}
              />
            ))}
          </div>
        );
      })}
      {onSubmit && (
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Submitting…' : submitLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
