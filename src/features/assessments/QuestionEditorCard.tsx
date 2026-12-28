import { Trash2 } from 'lucide-react';
import type { Question, QuestionType } from '../../db/dexie';
import type { QuestionTypeOption } from './types';

const QUESTION_TYPES: QuestionTypeOption[] = [
  { value: 'short-text', label: 'Short Text' },
  { value: 'long-text', label: 'Long Text' },
  { value: 'single-choice', label: 'Single Choice' },
  { value: 'multi-choice', label: 'Multi Choice' },
  { value: 'numeric', label: 'Numeric Range' },
  { value: 'file-upload', label: 'File Upload Stub' },
];

/**
 * Purpose: Edits a single assessment question's label, type, validation rules, and conditional visibility.
 * Why needed: Keeps AssessmentBuilderPage modular and strictly under the 300-line file limit.
 */
export default function QuestionEditorCard({
  question,
  allQuestions,
  onUpdate,
  onRemove,
}: {
  question: Question;
  allQuestions: Question[];
  onUpdate: (patch: Partial<Question>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="question-editor">
      <div className="question-editor-top">
        <input
          placeholder="Question label"
          value={question.label}
          onChange={(e) => onUpdate({ label: e.target.value })}
          style={{ flex: '1 1 180px' }}
        />
        <select
          value={question.type}
          onChange={(e) => onUpdate({ type: e.target.value as QuestionType })}
        >
          {QUESTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <button className="icon-btn" onClick={onRemove} aria-label="Remove question">
          <Trash2 size={14} />
        </button>
      </div>

      <div className="question-editor-row">
        <label className="qe-check">
          <input
            type="checkbox"
            checked={Boolean(question.required)}
            onChange={(e) => onUpdate({ required: e.target.checked })}
          />
          Required
        </label>

        {(question.type === 'single-choice' || question.type === 'multi-choice') && (
          <input
            placeholder="Options (comma separated)"
            value={(question.options ?? []).join(', ')}
            onChange={(e) =>
              onUpdate({
                options: e.target.value.split(',').map((o) => o.trim()).filter(Boolean),
              })
            }
            style={{ flex: 1 }}
          />
        )}

        {question.type === 'numeric' && (
          <>
            <input
              type="number"
              placeholder="Min"
              value={question.min ?? ''}
              onChange={(e) => onUpdate({ min: e.target.value === '' ? undefined : Number(e.target.value) })}
              style={{ width: 76 }}
            />
            <input
              type="number"
              placeholder="Max"
              value={question.max ?? ''}
              onChange={(e) => onUpdate({ max: e.target.value === '' ? undefined : Number(e.target.value) })}
              style={{ width: 76 }}
            />
          </>
        )}

        {(question.type === 'short-text' || question.type === 'long-text') && (
          <input
            type="number"
            placeholder="Max length"
            value={question.maxLength ?? ''}
            onChange={(e) => onUpdate({ maxLength: e.target.value === '' ? undefined : Number(e.target.value) })}
            style={{ width: 110 }}
          />
        )}
      </div>

      <div className="question-editor-row">
        <span style={{ fontSize: 12, color: 'var(--ink-faint)' }}>Show only if</span>
        <select
          value={question.showIf?.questionId ?? ''}
          onChange={(e) =>
            onUpdate(
              e.target.value
                ? { showIf: { questionId: e.target.value, equals: question.showIf?.equals ?? '' } }
                : { showIf: undefined },
            )
          }
        >
          <option value="">— always visible —</option>
          {allQuestions
            .filter((o) => o.id !== question.id)
            .map((o) => (
              <option key={o.id} value={o.id}>{o.label || '(untitled)'}</option>
            ))}
        </select>
        {question.showIf && (
          <input
            placeholder="equals value"
            value={question.showIf.equals}
            onChange={(e) =>
              onUpdate({
                showIf: { questionId: question.showIf!.questionId, equals: e.target.value },
              })
            }
            style={{ width: 130 }}
          />
        )}
      </div>
    </div>
  );
}
