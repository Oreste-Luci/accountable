import { Select } from './Select';
import styles from './TableFilter.module.css';

interface Props<Value extends string> {
  label: string;
  allLabel: string;
  options: readonly { value: Value; label: string }[];
  /** Nothing means all of them. */
  value: Value | undefined;
  onChange: (value: Value | '') => void;
}

const ALL = 'all';

export function TableFilter<Value extends string>({
  label,
  allLabel,
  options,
  value,
  onChange,
}: Props<Value>) {
  return (
    <Select<Value | typeof ALL>
      aria-label={label}
      className={styles.filter}
      value={value ?? ALL}
      options={[{ value: ALL, label: allLabel }, ...options]}
      onChange={(next) => onChange(next === ALL ? '' : (next as Value))}
    />
  );
}
