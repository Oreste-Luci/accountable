import { DeleteRecord } from '@/shared/ui/DeleteRecord';
import { linkToBlocker } from '../links';

interface Props {
  contact: { id: number; name: string };
  onDeleted: () => void;
  onClose: () => void;
}

export function DeleteContact({ contact, ...events }: Props) {
  return (
    <DeleteRecord
      section="contacts"
      id={contact.id}
      name={contact.name}
      blockedMessage={`${contact.name} can't be deleted while they're the main contact on a deal. Change the main contact on these deals first:`}
      linkTo={linkToBlocker}
      {...events}
    />
  );
}
