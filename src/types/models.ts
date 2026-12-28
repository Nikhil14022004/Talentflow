export type JobStatus = 'active' | 'archived';
export type Stage = 'applied' | 'screen' | 'tech' | 'offer' | 'hired' | 'rejected';

export interface Job {
  id: string;
  title: string;
  slug: string;
  status: JobStatus;
  tags: string[];
  order: number;
  company?: string;
  location?: string;
  salary?: string;
  createdAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  jobId: string;
  stage: Stage;
  appliedAt: string;
}

export interface TimelineEntry {
  id: string;
  candidateId: string;
  stage: Stage;
  note?: string;
  at: string;
}

export interface CandidateNote {
  id: string;
  candidateId: string;
  text: string;
  createdAt: string;
}

export type QuestionType =
  | 'single-choice'
  | 'multi-choice'
  | 'short-text'
  | 'long-text'
  | 'numeric'
  | 'file-upload';

export interface Question {
  id: string;
  type: QuestionType;
  label: string;
  options?: string[];
  required?: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  showIf?: { questionId: string; equals: string };
}

export interface Section {
  id: string;
  title: string;
  questions: Question[];
}

export interface Assessment {
  jobId: string;
  title: string;
  sections: Section[];
  updatedAt: string;
}

export interface AssessmentResponse {
  id: string;
  jobId: string;
  candidateId: string;
  answers: Record<string, unknown>;
  submittedAt: string;
}

export interface AnalyticsSummary {
  activeJobs: number;
  archivedJobs: number;
  totalCandidates: number;
  totalTags: number;
  jobsByTag: { tag: string; count: number }[];
  pipeline: { stage: string; count: number }[];
  topJobs: { title: string; count: number }[];
}
