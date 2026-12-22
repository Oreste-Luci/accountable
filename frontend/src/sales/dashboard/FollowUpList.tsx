import { useState } from 'react';
import { Link } from 'react-router';
import { formatShortDate, todayIso } from '@/shared/format';
import { Checkbox } from '@/shared/ui/Checkbox';
import { Panel } from '@/shared/ui/Panel';
import { useFinishFollowUp, type LoggedActivity } from '../activities/api';
import { KINDS } from '../activities/kinds';
import type { Dashboard } from './api';
import { groupFollowUps } from './followUps';
import styles from './FollowUpList.module.css';

export function FollowUpList({ followUps }: { followUps: Dashboard['follow_ups'] }) {
  const { due, last_day, later } = followUps;
  // The backend leaves out the ones that are done. Any ticked here stay until the user leaves
  // the page, in case it was a mistake.
  const [ticked, setTicked] = useState<LoggedActivity[]>([]);
  const waiting = new Set(due.map(({ id }) => id));
  const done = ticked
    .filter(({ id }) => !waiting.has(id))
    .map((activity) => ({ ...activity, follow_up_done: true }));
  const groups = groupFollowUps([...due, ...done], todayIso());

  return (
    <Panel title="Follow-ups" aside="Overdue and next 14 days">
      {groups.length === 0 && <p className={styles.note}>Nothing due in the next 14 days.</p>}
      {groups.map(({ name, items }) => (
        <section key={name} className={styles.group} aria-label={name}>
          <h3 className={name === 'Overdue' ? styles.overdueText : undefined}>
            {name}
            <span className="mono">{items.filter((item) => !item.follow_up_done).length}</span>
          </h3>
          <ul>
            {items.map((item) => (
              <FollowUp
                key={item.id}
                activity={item}
                isOverdue={name === 'Overdue'}
                onTick={() =>
                  setTicked((before) => [...before.filter(({ id }) => id !== item.id), item])
                }
              />
            ))}
          </ul>
        </section>
      ))}
      {later > 0 && (
        <p className={styles.note}>
          {later} more after {formatShortDate(last_day)}
        </p>
      )}
    </Panel>
  );
}

interface FollowUpProps {
  activity: LoggedActivity;
  isOverdue: boolean;
  onTick: () => void;
}

function FollowUp({ activity, isOverdue, onTick }: FollowUpProps) {
  const finish = useFinishFollowUp(activity.id);
  const { Icon, label } = KINDS[activity.kind];
  const { record, description, follow_up_date } = activity;
  const isDone = finish.isPending ? finish.variables : activity.follow_up_done;
  const isLate = isOverdue && !isDone;
  return (
    <li className={isLate ? `${styles.item} ${styles.overdue}` : styles.item}>
      <Checkbox
        label={`Follow-up done: ${description}`}
        checked={isDone}
        disabled={finish.isPending}
        isAlert={isLate}
        onChange={(done) => {
          onTick();
          finish.mutate(done);
        }}
      />
      <span className={styles.icon} title={label}>
        <Icon size={14} aria-label={label} />
      </span>
      <div className={styles.text}>
        <p className={isDone ? styles.done : undefined}>{description}</p>
        <p className={styles.record}>
          <Link to={`/${record.type}s/${record.id}`}>{record.name}</Link> ·{' '}
          {record.organization_name}
        </p>
      </div>
      <span className={styles.date}>{formatShortDate(follow_up_date!)}</span>
    </li>
  );
}
