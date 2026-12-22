import { z } from 'zod';
import { todayIso } from '@/shared/format';
import { requiredText } from '../formLimits';
import { isOpen, type Stage } from './stages';

const LARGEST_VALUE = 1_000_000_000;

interface Choice {
  id: number;
  name: string;
}

/** Whole dollars, typed with or without commas and the currency. */
export const dealValue = z
  .string()
  .transform((text) => text.replace(/usd|[$,\s]/gi, ''))
  .refine((text) => text !== '', 'Enter a value')
  .refine((text) => text === '' || /^\d+$/.test(text), 'Enter whole dollars, such as 12500')
  .transform(Number)
  .refine((value) => !(value > LARGEST_VALUE), 'Enter USD 1,000,000,000 or less');

const probability = z
  .string()
  .trim()
  .refine(
    (text) => /^\d{1,3}$/.test(text) && Number(text) <= 100,
    'Enter a whole number from 0 to 100',
  )
  .transform(Number);

function chosen(message: string) {
  return z.custom<Choice | null>().refine((choice) => choice !== null, message);
}

/** The fields that the full form and the board's short form both have. */
export const quickDealSchema = z.object({
  name: requiredText('Enter a name'),
  organization: chosen('Choose an organization'),
  main_contact: chosen('Choose a main contact'),
  value: dealValue,
  close_date: z.string().min(1, 'Choose a close date'),
});

export const dealSchema = quickDealSchema
  .extend({ stage: z.custom<Stage>(), probability })
  .refine((deal) => isOpen(deal.stage) || deal.close_date <= todayIso(), {
    path: ['close_date'],
    message: "A won or lost deal can't close in the future",
  });

export type QuickDealValues = z.input<typeof quickDealSchema>;
export type ValidQuickDeal = z.output<typeof quickDealSchema>;
export type DealValues = z.input<typeof dealSchema>;
export type ValidDeal = z.output<typeof dealSchema>;
