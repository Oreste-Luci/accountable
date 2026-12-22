import type { ReactNode } from 'react';
import styles from './Panel.module.css';

interface Props {
  title?: string;
  /** A short note or a button on the right of the title. */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, aside, className = '', children }: Props) {
  return (
    <section className={`${styles.panel} ${className}`} aria-label={title}>
      {title && (
        <div className={styles.head}>
          <h2>{title}</h2>
          {aside && <div className={styles.aside}>{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
