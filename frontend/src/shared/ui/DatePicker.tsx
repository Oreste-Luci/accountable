import { DayPicker } from '@daypicker/react';
import '@daypicker/react/style.css';
import { Calendar } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState } from 'react';
import { formatDate, parseDate, toIsoDate } from '@/shared/format';
import styles from './DatePicker.module.css';
import type { ControlProps } from './Field';
import fieldStyles from './Field.module.css';

interface Props extends Partial<ControlProps> {
  /** A date such as "2026-03-12", or nothing. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  canClear?: boolean;
}

export function DatePicker({
  value,
  onChange,
  placeholder = 'Choose a date',
  canClear,
  ...control
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = value ? parseDate(value) : undefined;

  function choose(next: string) {
    onChange(next);
    setIsOpen(false);
  }

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger
        {...control}
        // The label alone would hide the date from screen readers.
        aria-labelledby={control.id && `${control.id}-label ${control.id}`}
        className={fieldStyles.input}
      >
        {value ? formatDate(value) : <span className={styles.placeholder}>{placeholder}</span>}
        <Calendar size={16} aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={4} className={styles.popup}>
          <DayPicker
            mode="single"
            autoFocus
            weekStartsOn={1}
            showOutsideDays
            selected={selected}
            defaultMonth={selected}
            onSelect={(day) => choose(day ? toIsoDate(day) : value)}
          />
          {canClear && value && (
            <button type="button" className={styles.clear} onClick={() => choose('')}>
              Clear the date
            </button>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
