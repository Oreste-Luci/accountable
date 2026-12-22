import { useState } from 'react';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useTableParams } from '@/shared/ui/useTableParams';
import { useOrganizations, type OrganizationRow } from './api';
import { DeleteOrganization } from './DeleteOrganization';
import { OrganizationForm } from './OrganizationForm';
import { Website } from './Website';

const COLUMNS: Column<OrganizationRow>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name },
  { id: 'industry', header: 'Industry', cell: (row) => row.industry },
  { id: 'website', header: 'Website', cell: (row) => row.website && <Website address={row.website} /> },
];

export function OrganizationsPage() {
  const { params, change } = useTableParams(COLUMNS.map((column) => column.id));
  const organizations = useOrganizations(params);
  const [editing, setEditing] = useState<OrganizationRow | 'new' | null>(null);
  const [deleting, setDeleting] = useState<OrganizationRow | null>(null);

  return (
    <>
      <PageHeader title="Organizations" note="The companies you do business with" />
      <DataTable
        what="organizations"
        columns={COLUMNS}
        data={organizations.data}
        isError={organizations.isError}
        params={params}
        onChange={change}
        addLabel="Add organization"
        onAdd={() => setEditing('new')}
        linkTo={(row) => `/organizations/${row.id}`}
        onEdit={setEditing}
        onDelete={setDeleting}
      />
      {editing && (
        <OrganizationForm
          organization={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <DeleteOrganization
          organization={deleting}
          onDeleted={() => setDeleting(null)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
