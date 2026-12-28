import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal, Field, Button } from '../../components/ui';
import { useAllJobs } from '../jobs/hooks';
import { useCreateCandidate } from './hooks';
import { STAGES, stageLabel } from './stageMeta';
import type { Stage } from '../../db/dexie';

const schema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Valid email address is required'),
  jobId: z.string().min(1, 'Please select a job'),
  stage: z.enum(['applied', 'screen', 'tech', 'offer', 'hired', 'rejected']),
});

type FormValues = z.infer<typeof schema>;

/**
 * Purpose: Modal for adding or applying a new candidate to a job opening.
 * Why needed: Exercises `POST /api/candidates` from the UI with strict Zod validation.
 */
export default function CandidateModal({ defaultJobId = '', onClose }: { defaultJobId?: string; onClose: () => void }) {
  const { data: jobsData } = useAllJobs();
  const create = useCreateCandidate();
  const jobs = jobsData?.items ?? [];

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      jobId: defaultJobId || jobs[0]?.id || '',
      stage: 'applied',
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await create.mutateAsync({
        name: values.name,
        email: values.email,
        jobId: values.jobId,
        stage: values.stage as Stage,
      });
      onClose();
    } catch {
      // Handled via mutation toast notification
    }
  };

  return (
    <Modal title="Add / Apply Candidate" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Field label="Candidate Name" error={errors.name?.message}>
          <input {...register('name')} placeholder="e.g. Ananya Verma" />
        </Field>
        <Field label="Email Address" error={errors.email?.message}>
          <input {...register('email')} type="email" placeholder="ananya@example.com" />
        </Field>
        <Field label="Target Job" error={errors.jobId?.message}>
          <select {...register('jobId')}>
            <option value="">Select a job…</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} ({j.status})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Initial Stage">
          <select {...register('stage')}>
            {STAGES.map((s) => (
              <option key={s} value={s}>{stageLabel(s)}</option>
            ))}
          </select>
        </Field>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? 'Adding…' : 'Add Candidate'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
