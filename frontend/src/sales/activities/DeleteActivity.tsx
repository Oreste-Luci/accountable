import { saveErrorMessage } from '@/shared/api';
import { DeleteDialog } from '@/shared/ui/DeleteDialog';
import { useDeleteActivity, type LoggedActivity } from './api';
import { KINDS } from './kinds';

const NOTHING_LINKED = { blocking: [], activity_count: 0 };

export function DeleteActivity({ activity, onClose }: { activity: LoggedActivity; onClose: () => void }) {
  const remove = useDeleteActivity(activity.id);
  return (
    <DeleteDialog
      name={`this ${KINDS[activity.kind].label.toLowerCase()}`}
      check={NOTHING_LINKED}
      error={remove.error ? saveErrorMessage(remove.error) : undefined}
      isDeleting={remove.isPending}
      onDelete={() => remove.mutate(undefined, { onSuccess: onClose })}
      onClose={onClose}
    />
  );
}
