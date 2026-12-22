import { z } from 'zod';

// The backend has the same limits, in shared/fields.py.
const SHORT = 200;
const LONG = 5000;

export const optionalText = z.string().trim().max(SHORT, `Use ${SHORT} characters or fewer`);
export const optionalLongText = z.string().trim().max(LONG, `Use ${LONG} characters or fewer`);

export function requiredText(message: string) {
  return optionalText.min(1, message);
}
