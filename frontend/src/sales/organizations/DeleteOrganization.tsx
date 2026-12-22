import { DeleteRecord } from '@/shared/ui/DeleteRecord';
import { linkToBlocker } from '../links';

interface Props {
  organization: { id: number; name: string };
  onDeleted: () => void;
  onClose: () => void;
}

export function DeleteOrganization({ organization, ...events }: Props) {
  return (
    <DeleteRecord
      section="organizations"
      id={organization.id}
      name={organization.name}
      blockedMessage={`${organization.name} can't be deleted while it has contacts or deals. Move or delete these first:`}
      linkTo={linkToBlocker}
      {...events}
    />
  );
}
