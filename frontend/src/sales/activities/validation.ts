import { z } from 'zod';
import { optionalLongText } from '../formLimits';

/** The contact or deal an activity is for, as chosen in the form. */
export interface ChosenRecord {
  type: 'contact' | 'deal';
  id: number;
  name: string;
}

export const activitySchema = z.object({
  kind: z.enum(['note', 'call', 'email']),
  record: z
    .custom<ChosenRecord | null>()
    .refine((record) => record !== null, 'Choose a contact or a deal'),
  description: optionalLongText.min(1, 'Enter a description'),
  date: z.string().min(1, 'Choose a date'),
  time: z
    .string()
    .trim()
    .regex(/^([01]?\d|2[0-3]):[0-5]\d$/, 'Enter a time like 14:05'),
  follow_up_date: z.string(),
});

export type ActivityValues = z.input<typeof activitySchema>;
export type ValidActivity = z.output<typeof activitySchema>;
