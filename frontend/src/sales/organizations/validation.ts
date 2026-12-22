import { z } from 'zod';
import { optionalLongText, optionalText, requiredText } from '../formLimits';

export const organizationSchema = z.object({
  name: requiredText('Enter a name'),
  website: optionalText,
  industry: optionalText,
  notes: optionalLongText,
});

export type OrganizationValues = z.infer<typeof organizationSchema>;
