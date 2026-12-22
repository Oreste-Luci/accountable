import { Link } from 'react-router';
import { formatDate, formatShortWhen, splitDateTime } from '@/shared/format';
import { Badge } from '@/shared/ui/Badge';
import { Panel } from '@/shared/ui/Panel';
import type { TimelineEntry } from '../activities/api';
import { KINDS } from '../activities/kinds';
import { stageDetails } from '../deals/stages';
import styles from './RecentActivity.module.css';

export function RecentActivity({ entries }: { entries: TimelineEntry[] }) {
  return (
    <Panel title="Recent activity">
      {entries.length === 0 && <p className={styles.record}>Nothing logged yet.</p>}
      <ol className={styles.list}>
        {entries.map((entry) => (
          <Entry key={entry.id} entry={entry} />
        ))}
      </ol>
    </Panel>
  );
}

function Entry({ entry }: { entry: TimelineEntry }) {
  const { record, happened_at } = entry;
  const { label, tone } = KINDS[entry.kind];
  const { date, time } = splitDateTime(happened_at);
  const link = <Link to={`/${record.type}s/${record.id}`}>{record.name}</Link>;
  const tag = (
    <span className={styles.tag}>
      <Badge tone={tone}>{label}</Badge>
    </span>
  );
  return (
    <li className={styles.entry}>
      <time dateTime={happened_at} title={`${formatDate(date)} ${time}`} className={styles.when}>
        {formatShortWhen(happened_at)}
      </time>
      {entry.kind === 'stage_change' ? (
        <div className={styles.body}>
          <p>
            {tag}
            {link} moved from {stageDetails(entry.from_stage).name} to{' '}
            {stageDetails(entry.to_stage).name}
          </p>
          <p className={styles.record}>{record.organization_name}</p>
        </div>
      ) : (
        <div className={styles.body}>
          <p>
            {tag}
            {entry.description}
          </p>
          <p className={styles.record}>
            {link} · {record.organization_name}
          </p>
        </div>
      )}
    </li>
  );
}
