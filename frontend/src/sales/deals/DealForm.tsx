import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { DatePicker } from '@/shared/ui/DatePicker';
import { Field } from '@/shared/ui/Field';
import fieldStyles from '@/shared/ui/Field.module.css';
import { showSaveError } from '@/shared/ui/formErrors';
import { FormPanel } from '@/shared/ui/FormPanel';
import { Select } from '@/shared/ui/Select';
import { MainContactField } from '../contacts/MainContactField';
import type { OrganizationOption } from '../organizations/api';
import { OrganizationPicker } from '../organizations/OrganizationPicker';
import { useSaveDeal, type Deal } from './api';
import { closeDateAt } from './closeDateAt';
import { stageDetails, STAGES, type Stage } from './stages';
import { dealSchema, type DealValues, type ValidDeal } from './validation';

const STAGE_OPTIONS = STAGES.map(({ key, name }) => ({ value: key, label: name }));

interface Props {
  /** The deal to edit. Leave it out to add a new one. */
  deal?: Deal;
  /** The organization a new deal starts with. */
  organization?: OrganizationOption;
  onClose: () => void;
}

export function DealForm({ deal, organization, onClose }: Props) {
  const save = useSaveDeal(deal?.id);
  const form = useForm<DealValues, unknown, ValidDeal>({
    resolver: zodResolver(dealSchema),
    defaultValues: {
      name: deal?.name ?? '',
      organization: deal
        ? { id: deal.organization_id, name: deal.organization_name }
        : (organization ?? null),
      main_contact: deal ? { id: deal.main_contact_id, name: deal.main_contact_name } : null,
      stage: deal?.stage ?? 'new',
      value: deal ? String(deal.value) : '',
      probability: String(deal?.probability ?? stageDetails('new').usualProbability),
      close_date: deal?.close_date ?? '',
    },
  });
  const { register, control, handleSubmit, setValue, setError, watch, formState } = form;
  const { errors } = formState;

  // The backend follows the stage for these two, unless the user typed something else.
  const [typed, setTyped] = useState({ probability: false, close_date: false });

  function changeStage(stage: Stage) {
    setValue('stage', stage);
    const probability =
      deal && stage === deal.stage ? deal.probability : stageDetails(stage).usualProbability;
    setValue('probability', String(probability), { shouldValidate: formState.isSubmitted });
    if (deal && !typed.close_date) setValue('close_date', closeDateAt(deal, stage));
    setTyped((previous) => ({ ...previous, probability: false }));
  }

  return (
    <FormPanel
      title={deal ? 'Edit deal' : 'Add deal'}
      error={errors.root?.message}
      isSaving={save.isPending}
      onClose={onClose}
      onSubmit={handleSubmit((values) =>
        save.mutate(
          {
            name: values.name,
            organization_id: values.organization.id,
            main_contact_id: values.main_contact.id,
            stage: values.stage,
            value: values.value,
            probability: typed.probability ? values.probability : undefined,
            close_date: !deal || typed.close_date ? values.close_date : undefined,
          },
          { onSuccess: onClose, onError: (error) => showSaveError(error, setError) },
        ),
      )}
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
              <OrganizationPicker
                {...field}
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
            organization={watch('organization')}
            value={value}
            onChange={onChange}
            error={errors.main_contact?.message}
          />
        )}
      />
      <Field label="Value (USD)" error={errors.value?.message}>
        {(field) => (
          <input
            inputMode="numeric"
            className={`${fieldStyles.input} mono`}
            {...field}
            {...register('value')}
          />
        )}
      </Field>
      <Field label="Stage">
        {(field) => (
          <Controller
            control={control}
            name="stage"
            render={({ field: { value } }) => (
              <Select {...field} value={value} options={STAGE_OPTIONS} onChange={changeStage} />
            )}
          />
        )}
      </Field>
      <Field label="Probability of close (%)" error={errors.probability?.message}>
        {(field) => (
          <input
            inputMode="numeric"
            className={`${fieldStyles.input} mono`}
            {...field}
            {...register('probability', {
              onChange: () => setTyped((previous) => ({ ...previous, probability: true })),
            })}
          />
        )}
      </Field>
      <Field label="Close date" error={errors.close_date?.message}>
        {(field) => (
          <Controller
            control={control}
            name="close_date"
            render={({ field: { value, onChange } }) => (
              <DatePicker
                {...field}
                value={value}
                onChange={(next) => {
                  onChange(next);
                  setTyped((previous) => ({ ...previous, close_date: true }));
                }}
              />
            )}
          />
        )}
      </Field>
    </FormPanel>
  );
}
