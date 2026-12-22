import type { ReactNode } from 'react';
import styles from './RecordColumns.module.css';

/** The two columns under a record's header. */
export function RecordColumns({ children }: { children: ReactNode }) {
  return <div className={styles.columns}>{children}</div>;
}
