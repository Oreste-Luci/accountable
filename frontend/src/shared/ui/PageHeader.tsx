import { useEffect, type ReactNode } from 'react';
import styles from './PageHeader.module.css';

interface Props {
  title: string;
  note?: ReactNode;
  children?: ReactNode;
}

/** The row at the top of every page: its title, a short note, and its main actions. */
export function PageHeader({ title, note, children }: Props) {
  useEffect(() => {
    document.title = `${title} · Accountable`;
  }, [title]);

  return (
    <header className={styles.header}>
      <div className={styles.heading}>
        <h1>{title}</h1>
        {note && <p className={styles.note}>{note}</p>}
      </div>
      <div className={styles.actions}>{children}</div>
    </header>
  );
}
