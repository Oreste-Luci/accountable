import {
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, IconButton } from './Button';
import styles from './DataTable.module.css';
import { RowMenu } from './RowMenu';
import { SearchBox } from './SearchBox';
import type { TableParams } from './useTableParams';

const SEARCH_DELAY_MS = 300;

const features = tableFeatures({ rowSortingFeature, rowPaginationFeature });

export interface Page<Row> {
  items: Row[];
  total: number;
  page: number;
  page_size: number;
}

export interface Column<Row> {
  /** The backend's name for the column, used for sorting. */
  id: string;
  header: string;
  isNumber?: boolean;
  cell: (row: Row) => ReactNode;
}

interface Props<Row> {
  /** What the rows are, such as "deals". */
  what: string;
  columns: Column<Row>[];
  data: Page<Row> | undefined;
  isError?: boolean;
  params: TableParams;
  onChange: (changes: Partial<TableParams>, options?: { replace?: boolean }) => void;
  /** Whether a filter other than the search box is on. */
  isFiltered?: boolean;
  filters?: ReactNode;
  addLabel: string;
  onAdd: () => void;
  linkTo: (row: Row) => string;
  onEdit: (row: Row) => void;
  onDelete: (row: Row) => void;
}

/** A table of records. The backend does the searching, sorting and paging. */
export function DataTable<Row extends { id: number; name: string }>({
  what,
  columns,
  data,
  isError,
  params,
  onChange,
  isFiltered,
  filters,
  addLabel,
  onAdd,
  linkTo,
  onEdit,
  onDelete,
}: Props<Row>) {
  const navigate = useNavigate();
  const page = data?.page ?? params.page;
  const pageSize = data?.page_size ?? 25;
  const total = data?.total ?? 0;

  const table = useTable({
    features,
    data: data?.items ?? NO_ROWS,
    columns: columns.map(
      (column): ColumnDef<typeof features, Row> => ({
        id: column.id,
        accessorFn: (row) => row[column.id as keyof Row],
        header: column.header,
        cell: ({ row }) => column.cell(row.original),
        sortDescFirst: false,
      }),
    ),
    getRowId: (row) => String(row.id),
    manualSorting: true,
    manualPagination: true,
    enableSortingRemoval: false,
    enableMultiSort: false,
    rowCount: total,
    state: {
      sorting: [{ id: params.sort, desc: params.dir === 'desc' }],
      pagination: { pageIndex: page - 1, pageSize },
    },
    onSortingChange: (updater) => {
      const now = [{ id: params.sort, desc: params.dir === 'desc' }];
      const [next] = typeof updater === 'function' ? updater(now) : updater;
      if (next) onChange({ sort: next.id, dir: next.desc ? 'desc' : 'asc' });
    },
    onPaginationChange: (updater) => {
      const now = { pageIndex: page - 1, pageSize };
      const next = typeof updater === 'function' ? updater(now) : updater;
      onChange({ page: next.pageIndex + 1 });
    },
  });

  function openRecord(event: MouseEvent<HTMLTableRowElement>, row: Row) {
    // Links, buttons and the row's menu have their own clicks.
    if ((event.target as Element).closest('a, button, [role="menu"]')) return;
    navigate(linkTo(row));
  }

  return (
    <section className={styles.panel} aria-label={`Table of ${what}`}>
      <div className={styles.tools}>
        <TableSearch
          label={`Search ${what}`}
          value={params.q}
          onChange={(q) => onChange({ q }, { replace: true })}
        />
        {filters}
        <Button look="primary" onClick={onAdd} className={styles.add}>
          <Plus size={16} />
          {addLabel}
        </Button>
      </div>

      <table className={styles.table}>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header, index) => {
                const sorted = header.column.getIsSorted();
                return (
                  <th
                    key={header.id}
                    scope="col"
                    className={columns[index].isNumber ? styles.number : undefined}
                    aria-sort={
                      sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined
                    }
                  >
                    <button
                      type="button"
                      className={styles.sort}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <table.FlexRender header={header} />
                      {sorted === 'asc' && <ArrowUp size={13} aria-hidden="true" />}
                      {sorted === 'desc' && <ArrowDown size={13} aria-hidden="true" />}
                    </button>
                  </th>
                );
              })}
              <th className={styles.menu}>
                <span className={styles.hidden}>Actions</span>
              </th>
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} onClick={(event) => openRecord(event, row.original)}>
              {row.getAllCells().map((cell, index) => (
                <td key={cell.id} className={columns[index].isNumber ? styles.number : undefined}>
                  {index === 0 ? (
                    <Link to={linkTo(row.original)} className={styles.name}>
                      <table.FlexRender cell={cell} />
                    </Link>
                  ) : (
                    <table.FlexRender cell={cell} />
                  )}
                </td>
              ))}
              <td className={styles.menu}>
                <RowMenu
                  name={row.original.name}
                  onEdit={() => onEdit(row.original)}
                  onDelete={() => onDelete(row.original)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {isError && !data && <p className={styles.empty}>Couldn't load the {what}. Refresh to try again.</p>}
      {data && total === 0 && (
        <p className={styles.empty}>
          {params.q || isFiltered ? `No ${what} match your search.` : `No ${what} yet.`}
        </p>
      )}
      {total > 0 && (
        <div className={styles.foot}>
          <span className="mono" data-testid="page-range">
            {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of{' '}
            {total.toLocaleString('en-US')}
          </span>
          <IconButton
            label="Previous page"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <ChevronLeft size={18} />
          </IconButton>
          <IconButton
            label="Next page"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <ChevronRight size={18} />
          </IconButton>
        </div>
      )}
    </section>
  );
}

const NO_ROWS: never[] = [];

/** Waits until typing stops before it searches. */
function TableSearch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);

  // The address changed some other way, such as with the Back button.
  if (value !== lastValue) {
    setLastValue(value);
    if (value !== text.trim()) setText(value);
  }

  useEffect(() => {
    if (text.trim() === value) return;
    const timer = setTimeout(() => onChange(text.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  });

  return <SearchBox label={label} value={text} onChange={setText} />;
}
