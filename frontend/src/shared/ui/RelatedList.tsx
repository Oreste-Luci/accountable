import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './RelatedList.module.css';

interface Item {
  to: string;
  name: string;
  detail?: ReactNode;
  aside?: ReactNode;
}

/** A short table of linked records on a record's page. */
export function RelatedList({ items, empty }: { items: Item[]; empty: string }) {
  if (items.length === 0) return <p className={styles.empty}>{empty}</p>;
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.to}>
          <div className={styles.main}>
            <Link to={item.to}>{item.name}</Link>
            {item.detail && <div className={styles.detail}>{item.detail}</div>}
          </div>
          {item.aside && <div className={styles.aside}>{item.aside}</div>}
        </li>
      ))}
    </ul>
  );
}
