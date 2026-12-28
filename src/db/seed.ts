import { faker } from '@faker-js/faker';
import {
  db,
  type Job,
  type Candidate,
  type Stage,
  type Assessment,
  type Question,
  type QuestionType,
  type Section,
} from './dexie';

const TAGS = ['react', 'nodejs', 'sql', 'python', 'aws', 'design', 'agile', 'testing', 'linux', 'typescript'];
const STAGES: Stage[] = ['applied', 'screen', 'tech', 'offer', 'hired', 'rejected'];
const TITLES = [
  'Frontend Developer', 'Backend Engineer', 'Fullstack Engineer', 'Mobile App Developer',
  'Data Scientist', 'DevOps Engineer', 'QA Tester', 'Solutions Architect', 'ML Engineer',
  'Database Admin', 'Product Designer', 'Engineering Manager', 'Site Reliability Engineer',
  'Security Engineer', 'Technical Writer', 'Data Engineer', 'Platform Engineer', 'UX Researcher',
  'Growth Marketer', 'Sales Engineer', 'Support Engineer', 'iOS Developer', 'Android Developer',
  'Cloud Architect', 'Analytics Engineer',
];

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

/**
 * Purpose: Builds a deterministic 12-question assessment with conditional follow-up logic.
 * Why needed: Ensures every seeded assessment has 10+ questions and demonstrates all 6 field types.
 */
function buildSeedAssessment(job: Job): Assessment {
  const triggerId = crypto.randomUUID();
  const followUpId = crypto.randomUUID();
  const extraTypes: QuestionType[] = ['single-choice', 'multi-choice', 'short-text', 'long-text', 'numeric', 'file-upload'];

  const basicsQuestions: Question[] = [
    {
      id: triggerId,
      type: 'single-choice',
      label: 'Are you open to remote or hybrid collaboration across time zones?',
      options: ['Yes', 'No'],
      required: true,
    },
    {
      id: followUpId,
      type: 'short-text',
      label: 'Which primary time zone will you work from?',
      required: true,
      maxLength: 60,
      showIf: { questionId: triggerId, equals: 'Yes' },
    },
    {
      id: crypto.randomUUID(),
      type: 'numeric',
      label: 'Years of hands-on production experience',
      required: true,
      min: 0,
      max: 30,
    },
    {
      id: crypto.randomUUID(),
      type: 'file-upload',
      label: 'Upload your latest resume or portfolio PDF',
      required: false,
    },
  ];

  const makeSectionQuestions = (offset: number): Question[] =>
    Array.from({ length: 4 }).map((_, qi) => {
      const type = extraTypes[(offset + qi) % extraTypes.length];
      const base: Question = {
        id: crypto.randomUUID(),
        type,
        label: faker.lorem.sentence({ min: 5, max: 9 }).replace(/\.$/, '?'),
        required: qi % 2 === 0,
      };
      if (type === 'single-choice' || type === 'multi-choice') {
        return { ...base, options: ['Strong Fit', 'Intermediate', 'Learning', 'Expert'] };
      }
      if (type === 'numeric') return { ...base, min: 1, max: 10 };
      if (type === 'short-text') return { ...base, maxLength: 120 };
      if (type === 'long-text') return { ...base, maxLength: 500 };
      return base;
    });

  const sections: Section[] = [
    { id: crypto.randomUUID(), title: 'Basics & Availability', questions: basicsQuestions },
    { id: crypto.randomUUID(), title: 'Technical Depth', questions: makeSectionQuestions(1) },
    { id: crypto.randomUUID(), title: 'Scenario & Collaboration', questions: makeSectionQuestions(3) },
  ];

  return {
    jobId: job.id,
    title: `${job.title} Assessment`,
    sections,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Purpose: Populates IndexedDB with 25 jobs, 1,000 candidates, timelines, and 3 assessments.
 * Why needed: Runs only when the database is empty so user edits persist across refreshes.
 */
export async function seedIfEmpty(): Promise<void> {
  const jobCount = await db.jobs.count();
  if (jobCount > 0) return;

  const jobs: Job[] = TITLES.map((title, i) => {
    const tagCount = faker.number.int({ min: 2, max: 4 });
    const tags = faker.helpers.arrayElements(TAGS, tagCount);
    return {
      id: crypto.randomUUID(),
      title,
      slug: `${slugify(title)}-${i + 1}`,
      status: i < 19 ? 'active' : 'archived',
      tags,
      order: i,
      company: faker.company.name(),
      location: faker.helpers.arrayElement(['Bangalore, India', 'Delhi, India', 'Pune, India', 'Remote', 'Hyderabad, India']),
      salary: `₹${faker.number.int({ min: 8, max: 22 })}–${faker.number.int({ min: 24, max: 52 })} LPA`,
      createdAt: faker.date.recent({ days: 60 }).toISOString(),
    };
  });
  await db.jobs.bulkAdd(jobs);

  const candidates: Candidate[] = [];
  const timelineRows: { id: string; candidateId: string; stage: Stage; at: string }[] = [];

  for (let i = 0; i < 1000; i++) {
    const job = faker.helpers.arrayElement(jobs);
    const stage = faker.helpers.arrayElement(STAGES);
    const candidateId = crypto.randomUUID();
    const appliedAt = faker.date.recent({ days: 90 }).toISOString();
    candidates.push({
      id: candidateId,
      name: faker.person.fullName(),
      email: faker.internet.email().toLowerCase(),
      jobId: job.id,
      stage,
      appliedAt,
    });

    const stageIdx = STAGES.indexOf(stage);
    let cursor = new Date(appliedAt).getTime();
    for (let s = 0; s <= stageIdx; s++) {
      cursor += faker.number.int({ min: 1, max: 5 }) * 86400000;
      timelineRows.push({
        id: crypto.randomUUID(),
        candidateId,
        stage: STAGES[s],
        at: new Date(cursor).toISOString(),
      });
    }
  }
  await db.candidates.bulkAdd(candidates);
  await db.timelines.bulkAdd(timelineRows);

  const assessments = jobs.slice(0, 3).map(buildSeedAssessment);
  await db.assessments.bulkAdd(assessments);
}

/**
 * Purpose: Clears all local tables and re-runs initial seeding cleanly.
 * Why needed: Lets reviewers reset demo state anytime without opening DevTools.
 */
export async function resetAndSeed(): Promise<void> {
  await db.transaction('rw', [db.jobs, db.candidates, db.timelines, db.notes, db.assessments, db.responses], async () => {
    await db.jobs.clear();
    await db.candidates.clear();
    await db.timelines.clear();
    await db.notes.clear();
    await db.assessments.clear();
    await db.responses.clear();
  });
  await seedIfEmpty();
}
