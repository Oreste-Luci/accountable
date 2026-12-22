import { Check } from 'lucide-react';
import { Checkbox as Radix } from 'radix-ui';
import styles from './Checkbox.module.css';

interface Props {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  isAlert?: boolean;
}

export function Checkbox({ label, checked, onChange, disabled, isAlert }: Props) {
  return (
    <Radix.Root
      aria-label={label}
      className={isAlert ? `${styles.box} ${styles.alert}` : styles.box}
      checked={checked}
      disabled={disabled}
      onCheckedChange={(next) => onChange(next === true)}
    >
      <Radix.Indicator>
        <Check size={13} strokeWidth={3} />
      </Radix.Indicator>
    </Radix.Root>
  );
}
