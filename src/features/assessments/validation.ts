import type { Question, Section } from '../../types/models';

/**
 * Purpose: Evaluates conditional visibility (`showIf`) for a question against current answers.
 * Why needed: Shared across FormRenderer validation and visible rendering so hidden fields are skipped.
 */
export function isQuestionVisible(q: Question, values: Record<string, unknown>): boolean {
  if (!q.showIf) return true;
  const targetVal = values[q.showIf.questionId];
  if (Array.isArray(targetVal)) return targetVal.includes(q.showIf.equals);
  return String(targetVal ?? '') === q.showIf.equals;
}

/**
 * Purpose: Validates a single candidate answer against required, numeric range, and maxLength rules.
 * Why needed: Keeps runtime validation pure and testable outside React component state.
 */
export function validateQuestionAnswer(q: Question, value: unknown): string | null {
  const empty = value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
  if (q.required && empty) return 'This field is required';
  if (empty) return null;

  if (q.type === 'numeric') {
    const n = Number(value);
    if (Number.isNaN(n)) return 'Must be a valid number';
    if (q.min !== undefined && n < q.min) return `Minimum value is ${q.min}`;
    if (q.max !== undefined && n > q.max) return `Maximum value is ${q.max}`;
  }

  if ((q.type === 'short-text' || q.type === 'long-text') && q.maxLength && typeof value === 'string') {
    if (value.length > q.maxLength) return `Maximum ${q.maxLength} characters allowed`;
  }
  return null;
}

/**
 * Purpose: Validates an assessment builder draft before persisting to IndexedDB.
 * Why needed: Prevents saving empty titles, blank question labels, or choice fields with < 2 options.
 */
export function validateAssessmentDraft(title: string, sections: Section[]): string | null {
  if (!title.trim()) return 'Assessment title is required.';
  for (const section of sections) {
    if (!section.title.trim()) return 'Every section must have a title.';
    for (const q of section.questions) {
      if (!q.label.trim()) return `A question in "${section.title}" is missing its label.`;
      if ((q.type === 'single-choice' || q.type === 'multi-choice') && (q.options?.length ?? 0) < 2) {
        return `"${q.label}" needs at least 2 options.`;
      }
      if (q.type === 'numeric' && q.min !== undefined && q.max !== undefined && q.min > q.max) {
        return `"${q.label}" has a Min greater than Max.`;
      }
    }
  }
  return null;
}
