import type { Assessment, AssessmentResponse, QuestionType } from '../../db/dexie';

export interface SaveAssessmentPayload {
  title: Assessment['title'];
  sections: Assessment['sections'];
}

export interface SubmitAssessmentPayload {
  candidateId: string;
  answers: Record<string, unknown>;
}

export type BuilderPaneTab = 'builder' | 'preview' | 'responses';

export interface QuestionTypeOption {
  value: QuestionType;
  label: string;
}

export type AssessmentResponseItem = AssessmentResponse;
