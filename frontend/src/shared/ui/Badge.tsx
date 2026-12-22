import type { ReactNode } from 'react';
import styles from './Badge.module.css';

export type Tone =
  | 'sea-green'
  | 'marigold'
  | 'coral'
  | 'cerulean'
  | 'raspberry'
  | 'midnight'
  | 'lost';

/** A small label: dark text on a light tint of the same color. */
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}
