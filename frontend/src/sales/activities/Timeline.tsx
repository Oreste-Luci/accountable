import { useState } from 'react';
import { Link } from 'react-router';
import { formatDate, formatWhen, splitDateTime, todayIso } from '@/shared/format';
import { AddButton } from '@/shared/ui/AddButton';
import { Checkbox } from '@/shared/ui/Checkbox';
import { Panel } from '@/shared/ui/Panel';
import { RowMenu } from '@/shared/ui/RowMenu';
import { stageDetails } from '../deals/stages';
import { ActivityForm } from './ActivityForm';
import {
  useFinishFollowUp,
  useTimeline,
  type ActivityRecord,
  type LoggedActivity,
  type StageChange,
} from './api';
import { DeleteActivity } from './DeleteActivity';
import { KINDS } from './kinds';
import styles from './Timeline.module.css';

/** Everything that has happened with a contact or a deal, newest first. */
export function Timeline({ record }: { record: Pick<ActivityRecord, 'type' | 'id' | 'name'> }) {
  const { data: entries, isError } = useTimeline(`${record.type}s`, record.id);
  const [isLogging, setIsLogging] = useState(false);
  const [editing, setEditing] = useState<LoggedActivity | null>(null);
  const [deleting, setDeleting] = useState<LoggedActivity | null>(null);

  return (
    <Panel
      title="Timeline"
      aside={<AddButton label="Log activity" onClick={() => setIsLogging(true)} />}
    >
      {isError && !entries && <p className={styles.empty}>Couldn't load the timeline.</p>}
      {entries?.length === 0 && <p className={styles.empty}>Nothing logged yet.</p>}
      <ol className={styles.list}>
        {entries?.map((entry) =>
          entry.kind === 'stage_change' ? (
            <StageEntry key={entry.id} entry={entry} />
          ) : (
            <ActivityEntry
              key={entry.id}
              entry={entry}
              isElsewhere={entry.record.type !== record.type}
              onEdit={() => setEditing(entry)}
              onDelete={() => setDeleting(entry)}
            />
          ),
        )}
      </ol>
      {isLogging && <ActivityForm record={record} onClose={() => setIsLogging(false)} />}
      {editing && (
        <ActivityForm activity={editing} record={editing.record} onClose={() => setEditing(null)} />
      )}
      {deleting && <DeleteActivity activity={deleting} onClose={() => setDeleting(null)} />}
    </Panel>
  );
}

function When({ at }: { at: string }) {
  const { date, time } = splitDateTime(at);
  return (
    <time dateTime={at} title={`${formatDate(date)} ${time}`} className={styles.when}>
      {formatWhen(at)}
    </time>
  );
}

function StageEntry({ entry }: { entry: StageChange }) {
  const { Icon } = KINDS.stage_change;
  return (
    <li className={styles.stage}>
      <span className={styles.icon}>
        <Icon size={13} aria-hidden="true" />
      </span>
      <p>
        Moved from {stageDetails(entry.from_stage).name} to {stageDetails(entry.to_stage).name}
      </p>
      <When at={entry.happened_at} />
    </li>
  );
}

interface ActivityEntryProps {
  entry: LoggedActivity;
  /** Whether it was logged on a deal, and this is its main contact's timeline. */
  isElsewhere: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function ActivityEntry({ entry, isElsewhere, onEdit, onDelete }: ActivityEntryProps) {
  const { Icon, label } = KINDS[entry.kind];
  return (
    <li className={styles.entry}>
      <span className={`${styles.icon} ${styles[entry.kind]}`} title={label}>
        <Icon size={15} aria-label={label} />
      </span>
      <div className={styles.body}>
        <p className={styles.text}>{entry.description}</p>
        {isElsewhere && (
          <p className={styles.on}>
            Deal: <Link to={`/deals/${entry.record.id}`}>{entry.record.name}</Link>
          </p>
        )}
        {entry.follow_up_date && <FollowUp entry={entry} date={entry.follow_up_date} />}
      </div>
      <When at={entry.happened_at} />
      <RowMenu name={entry.description} onEdit={onEdit} onDelete={onDelete} />
    </li>
  );
}

function FollowUp({ entry, date }: { entry: LoggedActivity; date: string }) {
  const finish = useFinishFollowUp(entry.id);
  const isDone = finish.isPending ? finish.variables : entry.follow_up_done;
  const isOverdue = !isDone && date < todayIso();
  return (
    <div className={isOverdue ? `${styles.followUp} ${styles.overdue}` : styles.followUp}>
      <Checkbox
        label={`Follow-up done: ${entry.description}`}
        checked={isDone}
        disabled={finish.isPending}
        isAlert={isOverdue}
        onChange={(done) => finish.mutate(done)}
      />
      <span className={isDone ? styles.done : undefined}>
        {isOverdue ? 'Follow-up overdue' : 'Follow up'} {formatDate(date)}
      </span>
    </div>
  );
}
