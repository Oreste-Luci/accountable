import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { AddButton } from '@/shared/ui/AddButton';
import { LoadState } from '@/shared/ui/LoadState';
import { Panel } from '@/shared/ui/Panel';
import { RecordColumns } from '@/shared/ui/RecordColumns';
import { RecordHeader } from '@/shared/ui/RecordHeader';
import { RelatedList } from '@/shared/ui/RelatedList';
import { ContactForm } from '../contacts/ContactForm';
import { StatusBadge } from '../contacts/StatusBadge';
import { DealForm } from '../deals/DealForm';
import { DealList } from '../deals/DealList';
import { useOrganization } from './api';
import { DeleteOrganization } from './DeleteOrganization';
import { OrganizationForm } from './OrganizationForm';
import { Website } from './Website';

export function OrganizationPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: organization, error } = useOrganization(id);
  const [open, setOpen] = useState<'edit' | 'delete' | 'add contact' | 'add deal' | null>(null);
  const close = () => setOpen(null);

  if (!organization || error) return <LoadState what="Organization" error={error} />;

  return (
    <>
      <RecordHeader
        section={{ label: 'Organizations', to: '/organizations' }}
        name={organization.name}
        facts={[
          { label: 'Industry', value: organization.industry },
          {
            label: 'Website',
            value: organization.website && <Website address={organization.website} />,
          },
          { label: 'Notes', value: organization.notes },
        ]}
        onEdit={() => setOpen('edit')}
        onDelete={() => setOpen('delete')}
      />
      <RecordColumns>
        <Panel
          title="Contacts"
          aside={<AddButton label="Add contact" onClick={() => setOpen('add contact')} />}
        >
          <RelatedList
            empty="No contacts yet."
            items={organization.contacts.map((contact) => ({
              to: `/contacts/${contact.id}`,
              name: contact.name,
              detail: contact.job_title,
              aside: <StatusBadge status={contact.status} />,
            }))}
          />
        </Panel>
        <Panel
          title="Deals"
          aside={<AddButton label="Add deal" onClick={() => setOpen('add deal')} />}
        >
          <DealList deals={organization.deals} />
        </Panel>
      </RecordColumns>
      {open === 'add contact' && <ContactForm organization={organization} onClose={close} />}
      {open === 'add deal' && <DealForm organization={organization} onClose={close} />}
      {open === 'edit' && <OrganizationForm organization={organization} onClose={close} />}
      {open === 'delete' && (
        <DeleteOrganization
          organization={organization}
          onDeleted={() => navigate('/organizations')}
          onClose={close}
        />
      )}
    </>
  );
}
