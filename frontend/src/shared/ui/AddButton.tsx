import { Plus } from 'lucide-react';
import styles from './AddButton.module.css';

/** The small "Add" button in a panel's corner. */
export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className={styles.button} onClick={onClick}>
      <Plus size={14} />
      {label}
    </button>
  );
}
