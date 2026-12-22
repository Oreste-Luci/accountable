import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Field } from '@/shared/ui/Field';
import fieldStyles from '@/shared/ui/Field.module.css';
import { Picker, type PickerItem } from '@/shared/ui/Picker';
import type { OrganizationOption } from '../organizations/api';
import { findContacts } from './api';
import { ContactForm } from './ContactForm';
import styles from './ContactForm.module.css';

interface Props {
  /** Only this organization's contacts can be chosen. */
  organization: OrganizationOption | null;
  value: PickerItem | null;
  onChange: (contact: PickerItem | null) => void;
  error?: string;
  labelHidden?: boolean;
}

/** The main contact field of a deal. */
export function MainContactField({ organization, value, onChange, error, labelHidden }: Props) {
  const [isAdding, setIsAdding] = useState(false);
  const findKey = ['contacts', 'options', organization?.id ?? null];
  const all = useQuery({
    queryKey: [...findKey, ''],
    queryFn: () => findContacts('', organization!.id),
    enabled: organization !== null,
  });
  const hasNone = organization !== null && all.data?.length === 0;

  return (
    <>
      <Field
        label="Main contact"
        labelHidden={labelHidden}
        error={hasNone ? undefined : error}
        hint={
          hasNone && (
            <>
              No contacts at {organization.name} yet.{' '}
              <button type="button" className={styles.addLink} onClick={() => setIsAdding(true)}>
                Add one
              </button>
            </>
          )
        }
      >
        {(control) =>
          organization ? (
            <Picker<PickerItem>
              key={organization.id}
              {...control}
              value={value}
              onChange={onChange}
              find={(text) => findContacts(text, organization.id)}
              findKey={findKey}
              disabled={hasNone}
              placeholder={labelHidden ? 'Main contact' : 'Choose a contact'}
            />
          ) : (
            <input
              {...control}
              disabled
              className={fieldStyles.input}
              placeholder={labelHidden ? 'Main contact' : 'Choose an organization first'}
            />
          )
        }
      </Field>
      {isAdding && organization && (
        <ContactForm
          organization={organization}
          onSaved={onChange}
          onClose={() => setIsAdding(false)}
        />
      )}
    </>
  );
}
