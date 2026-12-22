import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { LoadState } from '@/shared/ui/LoadState';
import { Panel } from '@/shared/ui/Panel';
import { RecordColumns } from '@/shared/ui/RecordColumns';
import { RecordHeader } from '@/shared/ui/RecordHeader';
import { Timeline } from '../activities/Timeline';
import { DealList } from '../deals/DealList';
import { useContact } from './api';
import { ContactForm } from './ContactForm';
import { DeleteContact } from './DeleteContact';
import { StatusBadge } from './StatusBadge';

export function ContactPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: contact, error } = useContact(id);
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null);
  const close = () => setOpen(null);

  if (!contact || error) return <LoadState what="Contact" error={error} />;

  return (
    <>
      <RecordHeader
        section={{ label: 'Contacts', to: '/contacts' }}
        name={contact.name}
        badges={<StatusBadge status={contact.status} />}
        facts={[
          {
            label: 'Organization',
            value: (
              <Link to={`/organizations/${contact.organization_id}`}>{contact.organization_name}</Link>
            ),
          },
          { label: 'Job title', value: contact.job_title },
          { label: 'Email', value: contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a> },
          { label: 'Phone', value: contact.phone && <span className="mono">{contact.phone}</span> },
        ]}
        onEdit={() => setOpen('edit')}
        onDelete={() => setOpen('delete')}
      />
      <RecordColumns>
        <Panel title="Deals">
          <DealList deals={contact.deals} />
        </Panel>
        <Timeline record={{ type: 'contact', id: contact.id, name: contact.name }} />
      </RecordColumns>
      {open === 'edit' && <ContactForm contact={contact} onClose={close} />}
      {open === 'delete' && (
        <DeleteContact contact={contact} onDeleted={() => navigate('/contacts')} onClose={close} />
      )}
    </>
  );
}
