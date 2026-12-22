import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button } from '@/shared/ui/Button';
import { DatePicker } from '@/shared/ui/DatePicker';
import { Field } from '@/shared/ui/Field';
import fieldStyles from '@/shared/ui/Field.module.css';
import { showSaveError } from '@/shared/ui/formErrors';
import { MainContactField } from '../contacts/MainContactField';
import { useSaveDeal } from '../deals/api';
import { stageDetails, type Stage } from '../deals/stages';
import { quickDealSchema, type QuickDealValues, type ValidQuickDeal } from '../deals/validation';
import { OrganizationPicker } from '../organizations/OrganizationPicker';
import styles from './QuickAddDeal.module.css';

/** The short form at the top of a column, which adds a deal at that stage. */
export function QuickAddDeal({ stage, onClose }: { stage: Stage; onClose: () => void }) {
  const save = useSaveDeal();
  const { register, control, handleSubmit, setValue, setError, setFocus, watch, formState } =
    useForm<QuickDealValues, unknown, ValidQuickDeal>({
      resolver: zodResolver(quickDealSchema),
      defaultValues: { name: '', organization: null, main_contact: null, value: '', close_date: '' },
    });
  const { errors } = formState;
  useEffect(() => setFocus('name'), [setFocus]);

  return (
    <form
      noValidate
      className={styles.form}
      aria-label={`Add a deal to ${stageDetails(stage).name}`}
      onSubmit={handleSubmit(({ organization, main_contact, ...values }) =>
        save.mutate(
          {
            ...values,
            organization_id: organization.id,
            main_contact_id: main_contact.id,
            stage,
          },
          { onSuccess: onClose, onError: (error) => showSaveError(error, setError) },
        ),
      )}
    >
      <Field label="Name" labelHidden error={errors.name?.message}>
        {(field) => (
          <input
            className={fieldStyles.input}
            placeholder="Name"
            {...field}
            {...register('name')}
          />
        )}
      </Field>
      <Field label="Organization" labelHidden error={errors.organization?.message}>
        {(field) => (
          <Controller
            control={control}
            name="organization"
            render={({ field: { value, onChange } }) => (
              <OrganizationPicker
                {...field}
                placeholder="Organization"
                value={value}
                onChange={(next) => {
                  onChange(next);
                  setValue('main_contact', null);
                }}
              />
            )}
          />
        )}
      </Field>
      <Controller
        control={control}
        name="main_contact"
        render={({ field: { value, onChange } }) => (
          <MainContactField
            labelHidden
            organization={watch('organization')}
            value={value}
            onChange={onChange}
            error={errors.main_contact?.message}
          />
        )}
      />
      <Field label="Value (USD)" labelHidden error={errors.value?.message}>
        {(field) => (
          <input
            inputMode="numeric"
            className={fieldStyles.input}
            placeholder="Value (USD)"
            {...field}
            {...register('value')}
          />
        )}
      </Field>
      <Field label="Close date" labelHidden error={errors.close_date?.message}>
        {(field) => (
          <Controller
            control={control}
            name="close_date"
            render={({ field: { value, onChange } }) => (
              <DatePicker {...field} value={value} onChange={onChange} placeholder="Close date" />
            )}
          />
        )}
      </Field>
      {errors.root && (
        <p role="alert" className={fieldStyles.error}>
          {errors.root.message}
        </p>
      )}
      <div className={styles.buttons}>
        <Button className={styles.cancel} onClick={onClose}>
          Cancel
        </Button>
        <Button look="primary" className={styles.add} type="submit" disabled={save.isPending}>
          Add to {stageDetails(stage).name}
        </Button>
      </div>
    </form>
  );
}
