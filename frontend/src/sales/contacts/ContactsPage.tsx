import { useState } from 'react';
import { Link } from 'react-router';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { PageHeader } from '@/shared/ui/PageHeader';
import { TableFilter } from '@/shared/ui/TableFilter';
import { useTableParams } from '@/shared/ui/useTableParams';
import { useContacts, type ContactRow } from './api';
import { ContactForm, EditContact } from './ContactForm';
import { DeleteContact } from './DeleteContact';
import { StatusBadge, STATUSES } from './StatusBadge';

const COLUMNS: Column<ContactRow>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name },
  { id: 'job_title', header: 'Job title', cell: (row) => row.job_title },
  {
    id: 'organization',
    header: 'Organization',
    cell: (row) => <Link to={`/organizations/${row.organization_id}`}>{row.organization_name}</Link>,
  },
  { id: 'email', header: 'Email', cell: (row) => row.email },
  { id: 'phone', header: 'Phone', cell: (row) => row.phone && <span className="mono">{row.phone}</span> },
  { id: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
];

export function ContactsPage() {
  const { params, search, change } = useTableParams(COLUMNS.map((column) => column.id));
  const status = STATUSES.find(({ value }) => value === search.get('status'))?.value;
  const contacts = useContacts({ ...params, status });
  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<ContactRow | null>(null);
  const [deleting, setDeleting] = useState<ContactRow | null>(null);

  return (
    <>
      <PageHeader title="Contacts" note="Leads, qualified contacts and customers" />
      <DataTable
        what="contacts"
        columns={COLUMNS}
        data={contacts.data}
        isError={contacts.isError}
        params={params}
        onChange={change}
        isFiltered={status !== undefined}
        filters={
          <TableFilter
            label="Status"
            allLabel="All statuses"
            options={STATUSES}
            value={status}
            onChange={(next) => change({ status: next })}
          />
        }
        addLabel="Add contact"
        onAdd={() => setIsAdding(true)}
        linkTo={(row) => `/contacts/${row.id}`}
        onEdit={setEditing}
        onDelete={setDeleting}
      />
      {isAdding && <ContactForm onClose={() => setIsAdding(false)} />}
      {editing && <EditContact id={editing.id} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeleteContact
          contact={deleting}
          onDeleted={() => setDeleting(null)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
