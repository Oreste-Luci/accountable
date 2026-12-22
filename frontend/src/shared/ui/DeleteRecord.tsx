import { useMutation, useQuery } from '@tanstack/react-query';
import { api, saveErrorMessage, type Blocker } from '@/shared/api';
import { DeleteDialog, type DeleteCheck } from './DeleteDialog';

interface Props {
  /** The part of the API the record belongs to, such as "organizations". */
  section: string;
  id: number;
  name: string;
  blockedMessage?: string;
  linkTo?: (blocker: Blocker) => string;
  onDeleted: () => void;
  onClose: () => void;
}

/** Checks whether a record can be deleted, asks, and deletes it. */
export function DeleteRecord({ section, id, onDeleted, onClose, ...dialog }: Props) {
  const check = useQuery({
    queryKey: [section, id, 'delete-check'],
    queryFn: () => api.get<DeleteCheck>(`/${section}/${id}/delete-check`),
    gcTime: 0,
  });
  const remove = useMutation({
    mutationFn: () => api.delete(`/${section}/${id}`),
    meta: { deletes: [section, id] },
    onSuccess: onDeleted,
    // Something may have been linked to it since the check.
    onError: () => check.refetch(),
  });
  const error = remove.error ?? check.error;

  return (
    <DeleteDialog
      {...dialog}
      check={check.data}
      error={error ? saveErrorMessage(error) : undefined}
      isDeleting={remove.isPending || remove.isSuccess}
      onDelete={() => remove.mutate()}
      onClose={onClose}
    />
  );
}
