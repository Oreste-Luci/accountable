import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Field } from '@/shared/ui/Field';
import fieldStyles from '@/shared/ui/Field.module.css';
import { showSaveError } from '@/shared/ui/formErrors';
import { FormPanel } from '@/shared/ui/FormPanel';
import { useSaveOrganization, type OrganizationRow } from './api';
import { organizationSchema } from './validation';

interface Props {
  /** The organization to edit. Leave it out to add a new one. */
  organization?: OrganizationRow;
  onClose: () => void;
}

export function OrganizationForm({ organization, onClose }: Props) {
  const save = useSaveOrganization(organization?.id);
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: organization?.name ?? '',
      website: organization?.website ?? '',
      industry: organization?.industry ?? '',
      notes: organization?.notes ?? '',
    },
  });
  const { errors } = formState;

  return (
    <FormPanel
      title={organization ? 'Edit organization' : 'Add organization'}
      error={errors.root?.message}
      isSaving={save.isPending}
      onClose={onClose}
      onSubmit={handleSubmit((values) =>
        save.mutate(values, {
          onSuccess: onClose,
          onError: (error) => showSaveError(error, setError),
        }),
      )}
    >
      <Field label="Name" error={errors.name?.message}>
        {(control) => <input className={fieldStyles.input} {...control} {...register('name')} />}
      </Field>
      <Field label="Website" optional error={errors.website?.message}>
        {(control) => <input className={fieldStyles.input} {...control} {...register('website')} />}
      </Field>
      <Field label="Industry" optional error={errors.industry?.message}>
        {(control) => <input className={fieldStyles.input} {...control} {...register('industry')} />}
      </Field>
      <Field label="Notes" optional error={errors.notes?.message}>
        {(control) => <textarea className={fieldStyles.input} {...control} {...register('notes')} />}
      </Field>
    </FormPanel>
  );
}
