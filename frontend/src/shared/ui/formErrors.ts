import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError, saveErrorMessage } from '@/shared/api';

/** Shows a failed save in the form: beside its fields where it can, or above the buttons. */
export function showSaveError<Values extends FieldValues>(
  error: Error,
  setError: UseFormSetError<Values>,
): void {
  if (error instanceof ApiError) {
    for (const [field, message] of Object.entries(error.fields)) {
      setError(field as Path<Values>, { message });
    }
  }
  setError('root', { message: saveErrorMessage(error) });
}
