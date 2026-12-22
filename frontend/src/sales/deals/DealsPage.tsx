import { useState } from 'react';
import { Link } from 'react-router';
import { formatMoney } from '@/shared/format';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { PageHeader } from '@/shared/ui/PageHeader';
import { TableFilter } from '@/shared/ui/TableFilter';
import { useTableParams } from '@/shared/ui/useTableParams';
import { useDeals, type Deal } from './api';
import { CloseDate } from './CloseDate';
import { DealForm } from './DealForm';
import { DeleteDeal } from './DeleteDeal';
import { StageBadge } from './StageBadge';
import { STAGES } from './stages';

const COLUMNS: Column<Deal>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name },
  {
    id: 'organization',
    header: 'Organization',
    cell: (row) => <Link to={`/organizations/${row.organization_id}`}>{row.organization_name}</Link>,
  },
  {
    id: 'main_contact',
    header: 'Main contact',
    cell: (row) => <Link to={`/contacts/${row.main_contact_id}`}>{row.main_contact_name}</Link>,
  },
  { id: 'stage', header: 'Stage', cell: (row) => <StageBadge stage={row.stage} /> },
  { id: 'value', header: 'Value', isNumber: true, cell: (row) => formatMoney(row.value) },
  {
    id: 'probability',
    header: 'Probability',
    isNumber: true,
    cell: (row) => `${row.probability}%`,
  },
  {
    id: 'expected_revenue',
    header: 'Expected revenue',
    isNumber: true,
    cell: (row) => formatMoney(row.expected_revenue),
  },
  {
    id: 'close_date',
    header: 'Close date',
    isNumber: true,
    cell: (row) => <CloseDate date={row.close_date} isLate={row.is_late} />,
  },
];

const STAGE_OPTIONS = STAGES.map(({ key, name }) => ({ value: key, label: name }));

export function DealsPage() {
  const { params, search, change } = useTableParams(COLUMNS.map((column) => column.id));
  const stage = STAGES.find(({ key }) => key === search.get('stage'))?.key;
  const deals = useDeals({ ...params, stage });
  const [editing, setEditing] = useState<Deal | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);

  return (
    <>
      <PageHeader title="Deals" note="Every potential sale, open and closed" />
      <DataTable
        what="deals"
        columns={COLUMNS}
        data={deals.data}
        isError={deals.isError}
        params={params}
        onChange={change}
        isFiltered={stage !== undefined}
        filters={
          <TableFilter
            label="Stage"
            allLabel="All stages"
            options={STAGE_OPTIONS}
            value={stage}
            onChange={(next) => change({ stage: next })}
          />
        }
        addLabel="Add deal"
        onAdd={() => setEditing('new')}
        linkTo={(row) => `/deals/${row.id}`}
        onEdit={setEditing}
        onDelete={setDeleting}
      />
      {editing && (
        <DealForm
          deal={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <DeleteDeal
          deal={deleting}
          onDeleted={() => setDeleting(null)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
