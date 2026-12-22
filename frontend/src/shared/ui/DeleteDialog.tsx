import { AlertDialog } from 'radix-ui';
import { Link } from 'react-router';
import type { Blocker } from '@/shared/api';
import { Button } from './Button';
import styles from './DeleteDialog.module.css';
import { useReturnFocus } from './useReturnFocus';

const LISTED = 10;

export interface DeleteCheck {
  blocking: Blocker[];
  activity_count: number;
}

interface Props {
  /** What's being deleted, such as "Acme Ltd". */
  name: string;
  /** What a delete would run into. Nothing can be deleted until it's known. */
  check: DeleteCheck | undefined;
  /** Says why the delete is blocked, above the list of what's in the way. */
  blockedMessage?: string;
  linkTo?: (blocker: Blocker) => string;
  error?: string;
  isDeleting: boolean;
  onDelete: () => void;
  onClose: () => void;
}

/** Asks before a delete, or says why it can't be done. Render it only while it's open. */
export function DeleteDialog({
  name,
  check,
  blockedMessage,
  linkTo,
  error,
  isDeleting,
  onDelete,
  onClose,
}: Props) {
  const returnFocus = useReturnFocus();
  const blocking = check?.blocking ?? [];
  const isBlocked = blocking.length > 0;

  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={styles.overlay} />
        <AlertDialog.Content className={styles.dialog} onCloseAutoFocus={returnFocus}>
          <AlertDialog.Title className={styles.title}>
            {isBlocked ? `${name} can't be deleted yet` : `Delete ${name}?`}
          </AlertDialog.Title>
          <AlertDialog.Description className={styles.text}>
            {isBlocked ? blockedMessage : check ? describe(check.activity_count) : 'Checking…'}
          </AlertDialog.Description>
          {isBlocked && (
            <ul className={styles.list}>
              {blocking.slice(0, LISTED).map((blocker) => (
                <li key={`${blocker.type}-${blocker.id}`}>
                  {linkTo ? (
                    <Link to={linkTo(blocker)} onClick={onClose}>
                      {blocker.name}
                    </Link>
                  ) : (
                    blocker.name
                  )}
                  <span className={styles.type}>{blocker.type}</span>
                </li>
              ))}
              {blocking.length > LISTED && <li>and {blocking.length - LISTED} more</li>}
            </ul>
          )}
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          <div className={styles.buttons}>
            <AlertDialog.Cancel asChild>
              <Button>{isBlocked ? 'Close' : 'Cancel'}</Button>
            </AlertDialog.Cancel>
            {!isBlocked && (
              <Button look="danger" disabled={!check || isDeleting} onClick={onDelete}>
                Delete
              </Button>
            )}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

function describe(activityCount: number): string {
  if (activityCount === 0) return "This can't be undone.";
  const what =
    activityCount === 1 ? '1 activity or follow-up' : `${activityCount} activities and follow-ups`;
  return `${what} will be deleted too. This can't be undone.`;
}
