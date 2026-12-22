import { useState } from 'react';
import { Field } from '@/shared/ui/Field';
import { Picker, type PickerItem } from '@/shared/ui/Picker';
import { Select } from '@/shared/ui/Select';
import { findContacts } from '../contacts/api';
import { findDeals } from '../deals/api';
import type { ChosenRecord } from './validation';

const TYPES = [
  { value: 'contact', label: 'Contact' },
  { value: 'deal', label: 'Deal' },
] as const;

interface Option extends PickerItem {
  organization_name: string;
}

const FINDERS: Record<ChosenRecord['type'], (text: string) => Promise<Option[]>> = {
  contact: (text) => findContacts(text),
  deal: findDeals,
};

interface Props {
  value: ChosenRecord | null;
  onChange: (record: ChosenRecord | null) => void;
  error?: string;
}

/** Chooses the contact or deal an activity is for. */
export function RecordField({ value, onChange, error }: Props) {
  const [type, setType] = useState<ChosenRecord['type']>('contact');
  return (
    <>
      <Field label="For a">
        {(field) => (
          <Select
            {...field}
            value={type}
            options={TYPES}
            onChange={(next) => {
              setType(next);
              onChange(null);
            }}
          />
        )}
      </Field>
      <Field label={type === 'contact' ? 'Contact' : 'Deal'} error={error}>
        {(field) => (
          <Picker<Option>
            key={type}
            {...field}
            value={value && { ...value, organization_name: '' }}
            onChange={(option) => onChange(option && { type, id: option.id, name: option.name })}
            find={FINDERS[type]}
            findKey={[`${type}s`, 'options']}
            detail={(option) => option.organization_name}
            placeholder={`Choose a ${type}`}
          />
        )}
      </Field>
    </>
  );
}
