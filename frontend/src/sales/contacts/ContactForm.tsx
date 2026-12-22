import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { Field } from '@/shared/ui/Field';
import fieldStyles from '@/shared/ui/Field.module.css';
import { showSaveError } from '@/shared/ui/formErrors';
import { FormPanel } from '@/shared/ui/FormPanel';
import { Select } from '@/shared/ui/Select';
import type { OrganizationOption } from '../organizations/api';
import { OrganizationPicker } from '../organizations/OrganizationPicker';
import { useContact, useSaveContact, type Contact } from './api';
import styles from './ContactForm.module.css';
import { STATUSES } from './StatusBadge';
import { contactSchema, type ContactValues, type ValidContact } from './validation';

interface Props {
  /** The contact to edit. Leave it out to add a new one. */
  contact?: Contact;
  /** The organization a new contact starts with. */
  organization?: OrganizationOption;
  onSaved?: (contact: Contact) => void;
  onClose: () => void;
}

export function ContactForm({ contact, organization, onSaved, onClose }: Props) {
  const save = useSaveContact(contact?.id);
  const { register, control, handleSubmit, setError, watch, formState } = useForm<
    ContactValues,
    unknown,
    ValidContact
  >({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: contact?.name ?? '',
      organization: contact
        ? { id: contact.organization_id, name: contact.organization_name }
        : (organization ?? null),
      email: contact?.email ?? '',
      phone: contact?.phone ?? '',
      job_title: contact?.job_title ?? '',
      status: contact?.status ?? 'lead',
    },
  });
  const { errors } = formState;

  // Their deals' main contact has to work at the deal's organization, so they can't move yet.
  const chosen = watch('organization');
  const isMoving = contact && chosen && chosen.id !== contact.organization_id;
  const dealsInTheWay = isMoving ? contact.deals : [];

  return (
    <FormPanel
      title={contact ? 'Edit contact' : 'Add contact'}
      error={errors.root?.message}
      isSaving={save.isPending}
      onClose={onClose}
      onSubmit={handleSubmit(({ organization: employer, ...values }) => {
        if (dealsInTheWay.length > 0) return;
        save.mutate(
          { ...values, organization_id: employer.id },
          {
            onSuccess: (saved) => {
              onSaved?.(saved);
              onClose();
            },
            onError: (error) => showSaveError(error, setError),
          },
        );
      })}
    >
      <Field label="Name" error={errors.name?.message}>
        {(field) => <input className={fieldStyles.input} {...field} {...register('name')} />}
      </Field>
      <Field label="Organization" error={errors.organization?.message}>
        {(field) => (
          <Controller
            control={control}
            name="organization"
            render={({ field: { value, onChange } }) => (
              <OrganizationPicker {...field} value={value} onChange={onChange} />
            )}
          />
        )}
      </Field>
      {contact && dealsInTheWay.length > 0 && (
        <div role="alert" className={styles.blocked}>
          <p>
            {contact.name} can't move to another organization while they're the main contact on
            these deals. Change the deals' main contact first:
          </p>
          <ul>
            {dealsInTheWay.map((deal) => (
              <li key={deal.id}>
                <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Field label="Status">
        {(field) => (
          <Controller
            control={control}
            name="status"
            render={({ field: { value, onChange } }) => (
              <Select {...field} value={value} options={STATUSES} onChange={onChange} />
            )}
          />
        )}
      </Field>
      <Field label="Job title" optional error={errors.job_title?.message}>
        {(field) => <input className={fieldStyles.input} {...field} {...register('job_title')} />}
      </Field>
      <Field label="Email" optional error={errors.email?.message}>
        {(field) => (
          <input type="email" className={fieldStyles.input} {...field} {...register('email')} />
        )}
      </Field>
      <Field label="Phone" optional error={errors.phone?.message}>
        {(field) => (
          <input type="tel" className={fieldStyles.input} {...field} {...register('phone')} />
        )}
      </Field>
    </FormPanel>
  );
}

/** Edits a contact from a table, where their deals aren't loaded yet. */
export function EditContact({ id, onClose }: { id: number; onClose: () => void }) {
  // Waits for the first answer only: saving fetches again, and the form must outlast that.
  const { data: contact, isFetchedAfterMount } = useContact(id);
  if (!contact || !isFetchedAfterMount) return null;
  return <ContactForm contact={contact} onClose={onClose} />;
}
