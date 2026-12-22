import { Pencil, Trash2 } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Button } from './Button';
import styles from './RecordHeader.module.css';

interface Props {
  section: { label: string; to: string };
  name: string;
  badges?: ReactNode;
  facts: { label: string; value: ReactNode }[];
  onEdit: () => void;
  onDelete: () => void;
  children?: ReactNode;
}

/** The panel at the top of a record's page: its name, its key facts, Edit and Delete. */
export function RecordHeader({ section, name, badges, facts, onEdit, onDelete, children }: Props) {
  useEffect(() => {
    document.title = `${name} · Accountable`;
  }, [name]);

  return (
    <header className={styles.panel}>
      <Link to={section.to} className={styles.section}>
        {section.label}
      </Link>
      <div className={styles.top}>
        <h1>{name}</h1>
        {badges}
        <div className={styles.buttons}>
          <Button onClick={onEdit}>
            <Pencil size={15} />
            Edit
          </Button>
          <Button onClick={onDelete}>
            <Trash2 size={15} />
            Delete
          </Button>
        </div>
      </div>
      <dl className={styles.facts}>
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || <span className={styles.none}>Not set</span>}</dd>
          </div>
        ))}
      </dl>
      {children}
    </header>
  );
}
