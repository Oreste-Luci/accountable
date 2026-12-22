import { ArrowRight, Mail, Phone, StickyNote, type LucideIcon } from 'lucide-react';
import type { Tone } from '@/shared/ui/Badge';
import type { TimelineEntry } from './api';

type Kind = TimelineEntry['kind'];

export const KINDS: Record<Kind, { label: string; Icon: LucideIcon; tone: Tone }> = {
  note: { label: 'Note', Icon: StickyNote, tone: 'marigold' },
  call: { label: 'Call', Icon: Phone, tone: 'cerulean' },
  email: { label: 'Email', Icon: Mail, tone: 'coral' },
  stage_change: { label: 'Stage', Icon: ArrowRight, tone: 'sea-green' },
};

export const LOGGED_KINDS = (['note', 'call', 'email'] as const).map((value) => ({
  value,
  label: KINDS[value].label,
}));
