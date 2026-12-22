import { useId, type ReactNode } from 'react';
import styles from './Field.module.css';

/** What the control inside a field needs, to be tied to its label and its error. */
export interface ControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface Props {
  label: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  /** Hides the label from view, where the placeholder already shows it. */
  labelHidden?: boolean;
  children: (control: ControlProps) => ReactNode;
}

export function Field({ label, error, hint, optional, labelHidden, children }: Props) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={styles.field}>
      <label htmlFor={id} id={`${id}-label`} className={labelHidden ? styles.hidden : styles.label}>
        {label}
        {optional && <span className={styles.optional}> (optional)</span>}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error || hint ? messageId : undefined,
      })}
      {(error || hint) && (
        <p id={messageId} className={error ? styles.error : styles.hint}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
