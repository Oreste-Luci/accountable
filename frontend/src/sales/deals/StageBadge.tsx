import { Badge } from '@/shared/ui/Badge';
import { stageDetails, type Stage } from './stages';

export function StageBadge({ stage }: { stage: Stage }) {
  const { tone, name } = stageDetails(stage);
  return <Badge tone={tone}>{name}</Badge>;
}

export function LateBadge() {
  return <Badge tone="raspberry">Late</Badge>;
}
