import Dexie, { type Table } from 'dexie';
import type {
  Assessment,
  AssessmentResponse,
  Candidate,
  CandidateNote,
  Job,
  TimelineEntry,
} from '../types/models';

export type {
  Assessment,
  AssessmentResponse,
  Candidate,
  CandidateNote,
  Job,
  JobStatus,
  Question,
  QuestionType,
  Section,
  Stage,
  TimelineEntry,
} from '../types/models';

class TalentFlowDB extends Dexie {
  jobs!: Table<Job, string>;
  candidates!: Table<Candidate, string>;
  timelines!: Table<TimelineEntry, string>;
  notes!: Table<CandidateNote, string>;
  assessments!: Table<Assessment, string>;
  responses!: Table<AssessmentResponse, string>;

  constructor() {
    super('talentflow');
    this.version(1).stores({
      jobs: 'id, status, order, slug',
      candidates: 'id, jobId, stage, name, email',
      timelines: 'id, candidateId, at',
      notes: 'id, candidateId',
      assessments: 'jobId',
      responses: 'id, jobId, candidateId',
    });
  }
}

export const db = new TalentFlowDB();
