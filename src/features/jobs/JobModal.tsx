import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal, Field, Button } from '../../components/ui';
import { useAllJobs, useCreateJob, useUpdateJob } from './hooks';
import type { Job } from '../../types/models';

const schema = z.object({
  title: z.string().trim().min(2, 'Title is required (at least 2 characters)'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required')
    .regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers, and hyphens only'),
  status: z.enum(['active', 'archived']),
  tags: z.string(),
  company: z.string().optional(),
  location: z.string().optional(),
  salary: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

function toSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

/**
 * Purpose: Modal form for creating or editing a job with auto-slug generation and uniqueness check.
 * Why needed: Enforces required title and unique slug validation via API cache & server response.
 */
export default function JobModal({ job, onClose }: { job?: Job; onClose: () => void }) {
  const { data: allJobsData } = useAllJobs();
  const create = useCreateJob();
  const update = useUpdateJob();
  const [slugTouched, setSlugTouched] = useState(Boolean(job));

  const { register, handleSubmit, setValue, formState: { errors }, setError } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: job
      ? {
          title: job.title,
          slug: job.slug,
          status: job.status,
          tags: job.tags.join(', '),
          company: job.company ?? '',
          location: job.location ?? '',
          salary: job.salary ?? '',
        }
      : { title: '', slug: '', status: 'active', tags: '', company: '', location: '', salary: '' },
  });

  const titleField = register('title');
  const slugField = register('slug');

  const onSubmit = async (values: FormValues) => {
    const duplicate = (allJobsData?.items ?? []).find(
      (j) => j.slug.toLowerCase() === values.slug.toLowerCase() && j.id !== job?.id,
    );
    if (duplicate) {
      setError('slug', { message: 'This slug is already in use by another job' });
      return;
    }

    const payload = {
      title: values.title,
      slug: values.slug,
      status: values.status,
      tags: values.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
      company: values.company?.trim() || undefined,
      location: values.location?.trim() || undefined,
      salary: values.salary?.trim() || undefined,
    };

    try {
      if (job) await update.mutateAsync({ id: job.id, patch: payload });
      else await create.mutateAsync(payload);
      onClose();
    } catch (err) {
      if (err instanceof Error && err.message.toLowerCase().includes('slug')) {
        setError('slug', { message: err.message });
      }
    }
  };

  const pending = create.isPending || update.isPending;

  return (
    <Modal title={job ? 'Edit Job' : 'Create New Job'} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Field label="Job Title" error={errors.title?.message}>
          <input
            {...titleField}
            placeholder="e.g. Senior Frontend Engineer"
            onChange={(e) => {
              titleField.onChange(e);
              if (!slugTouched) setValue('slug', toSlug(e.target.value), { shouldValidate: true });
            }}
          />
        </Field>
        <Field label="Unique Slug" error={errors.slug?.message}>
          <input
            {...slugField}
            className="mono"
            placeholder="senior-frontend-engineer"
            onChange={(e) => {
              setSlugTouched(true);
              slugField.onChange(e);
            }}
          />
        </Field>
        <div className="form-grid-2">
          <Field label="Status">
            <select {...register('status')}>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
          <Field label="Tags (comma separated)">
            <input {...register('tags')} placeholder="react, typescript, remote" />
          </Field>
        </div>
        <div className="form-grid-2">
          <Field label="Company">
            <input {...register('company')} placeholder="TalentFlow Labs" />
          </Field>
          <Field label="Location">
            <input {...register('location')} placeholder="Remote / Bangalore" />
          </Field>
        </div>
        <Field label="Compensation Range">
          <input {...register('salary')} placeholder="₹18–32 LPA" />
        </Field>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving…' : job ? 'Save Changes' : 'Create Job'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
