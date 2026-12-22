import { DeleteRecord } from '@/shared/ui/DeleteRecord';

interface Props {
  deal: { id: number; name: string };
  onDeleted: () => void;
  onClose: () => void;
}

export function DeleteDeal({ deal, ...events }: Props) {
  return <DeleteRecord section="deals" id={deal.id} name={deal.name} {...events} />;
}
