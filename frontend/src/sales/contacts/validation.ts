import { z } from 'zod';
import type { OrganizationOption } from '../organizations/api';
import { optionalText, requiredText } from '../formLimits';

// The backend checks the same pattern.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const contactSchema = z.object({
  name: requiredText('Enter a name'),
  organization: z
    .custom<OrganizationOption | null>()
    .refine((organization) => organization !== null, 'Choose an organization'),
  email: optionalText.refine(
    (email) => email === '' || EMAIL.test(email),
    'Enter an email address like jane@example.com',
  ),
  phone: optionalText,
  job_title: optionalText,
  status: z.enum(['lead', 'qualified', 'customer']),
});

/** What's in the form while it's being filled in, when there may be no organization yet. */
export type ContactValues = z.input<typeof contactSchema>;
export type ValidContact = z.output<typeof contactSchema>;
