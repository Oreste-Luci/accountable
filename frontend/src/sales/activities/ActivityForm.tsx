import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { splitDateTime, toIsoDate } from '@/shared/format';
import { DatePicker } from '@/shared/ui/DatePicker';
import { Field } from '@/shared/ui/Field';
import fieldStyles from '@/shared/ui/Field.module.css';
import { showSaveError } from '@/shared/ui/formErrors';
import { FormPanel } from '@/shared/ui/FormPanel';
import { Select } from '@/shared/ui/Select';
import styles from './ActivityForm.module.css';
import { useSaveActivity, type ActivityRecord, type LoggedActivity } from './api';
import { LOGGED_KINDS } from './kinds';
import { RecordField } from './RecordField';
import { activitySchema, type ActivityValues, type ValidActivity } from './validation';

interface Props {
  /** The activity to edit. Leave it out to log a new one. */
  activity?: LoggedActivity;
  /** The contact or deal it's for. Leave it out to let the user choose. */
  record?: Pick<ActivityRecord, 'type' | 'id' | 'name'>;
  onClose: () => void;
}

export function ActivityForm({ activity, record, onClose }: Props) {
  const save = useSaveActivity(activity?.id);
  const when = activity ? splitDateTime(activity.happened_at) : now();
  const { register, control, handleSubmit, setError, formState } = useForm<
    ActivityValues,
    unknown,
    ValidActivity
  >({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      kind: activity?.kind ?? 'note',
      record: record ?? null,
      description: activity?.description ?? '',
      date: when.date,
      time: when.time,
      follow_up_date: activity?.follow_up_date ?? '',
    },
  });
  const { errors } = formState;

  return (
    <FormPanel
      title={activity ? 'Edit activity' : 'Log activity'}
      error={errors.root?.message}
      isSaving={save.isPending}
      onClose={onClose}
      onSubmit={handleSubmit(({ date, time, follow_up_date, ...values }) =>
        save.mutate(
          {
            ...values,
            happened_at: `${date}T${time.padStart(5, '0')}:00`,
            follow_up_date: follow_up_date || null,
          },
          { onSuccess: onClose, onError: (error) => showSaveError(error, setError) },
        ),
      )}
    >
      {record ? (
        <p className={styles.for}>
          For <strong>{record.name}</strong>
        </p>
      ) : (
        <Controller
          control={control}
          name="record"
          render={({ field: { value, onChange } }) => (
            <RecordField value={value} onChange={onChange} error={errors.record?.message} />
          )}
        />
      )}
      <Field label="Type">
        {(field) => (
          <Controller
            control={control}
            name="kind"
            render={({ field: { value, onChange } }) => (
              <Select {...field} value={value} options={LOGGED_KINDS} onChange={onChange} />
            )}
          />
        )}
      </Field>
      <Field label="Description" error={errors.description?.message}>
        {(field) => (
          <textarea className={fieldStyles.input} {...field} {...register('description')} />
        )}
      </Field>
      <div className={styles.when}>
        <Field label="Date" error={errors.date?.message}>
          {(field) => (
            <Controller
              control={control}
              name="date"
              render={({ field: { value, onChange } }) => (
                <DatePicker {...field} value={value} onChange={onChange} />
              )}
            />
          )}
        </Field>
        <Field label="Time" error={errors.time?.message}>
          {(field) => (
            <input className={`${fieldStyles.input} mono`} {...field} {...register('time')} />
          )}
        </Field>
      </div>
      <Field label="Follow-up date" optional hint="Shows on the dashboard until it's marked done.">
        {(field) => (
          <Controller
            control={control}
            name="follow_up_date"
            render={({ field: { value, onChange } }) => (
              <DatePicker
                {...field}
                value={value}
                onChange={onChange}
                placeholder="No follow-up"
                canClear
              />
            )}
          />
        )}
      </Field>
    </FormPanel>
  );
}

function now(): { date: string; time: string } {
  const moment = new Date();
  const pad = (part: number) => String(part).padStart(2, '0');
  return {
    date: toIsoDate(moment),
    time: `${pad(moment.getHours())}:${pad(moment.getMinutes())}`,
  };
}
