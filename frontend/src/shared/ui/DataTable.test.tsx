import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, expect, test, vi } from 'vitest';
import { DataTable, type Column, type Page } from './DataTable';
import { useTableParams } from './useTableParams';

interface Row {
  id: number;
  name: string;
  size: number;
}

const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name },
  { id: 'size', header: 'Size', isNumber: true, cell: (row) => row.size },
];

const someRows: Page<Row> = {
  items: [
    { id: 1, name: 'Acme', size: 5 },
    { id: 2, name: 'Beta', size: 9 },
  ],
  total: 60,
  page: 1,
  page_size: 25,
};
const noRows: Page<Row> = { items: [], total: 0, page: 1, page_size: 25 };

let address = '';
beforeEach(() => {
  address = '';
});

function Table({ data }: { data: Page<Row> }) {
  const location = useLocation();
  address = location.pathname + location.search;
  const { params, change } = useTableParams(columns.map((column) => column.id));
  return (
    <DataTable
      what="things"
      columns={columns}
      data={{ ...data, page: Math.min(params.page, 3) }}
      params={params}
      onChange={change}
      addLabel="Add thing"
      onAdd={() => {}}
      linkTo={(row) => `/things/${row.id}`}
      onEdit={() => {}}
      onDelete={() => {}}
    />
  );
}

function show(data: Page<Row>, at = '/things') {
  render(
    <MemoryRouter initialEntries={[at]}>
      <Table data={data} />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

test('clicking a heading sorts by it, and clicking again reverses it', async () => {
  const user = show(someRows);
  expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'ascending');

  await user.click(screen.getByRole('button', { name: 'Size' }));
  expect(address).toBe('/things?sort=size');
  expect(screen.getByRole('columnheader', { name: 'Size' })).toHaveAttribute('aria-sort', 'ascending');

  await user.click(screen.getByRole('button', { name: 'Size' }));
  expect(address).toBe('/things?sort=size&dir=desc');

  await user.click(screen.getByRole('button', { name: 'Size' }));
  expect(address).toBe('/things?sort=size');
});

test('paging shows which rows these are, and stops at each end', async () => {
  const user = show(someRows);
  expect(screen.getByText('1–25 of 60')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();

  await user.click(screen.getByRole('button', { name: 'Next page' }));
  expect(address).toBe('/things?page=2');
  expect(screen.getByText('26–50 of 60')).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByText('51–60 of 60')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
});

test('sorting and searching go back to the first page', async () => {
  const user = show(someRows, '/things?page=2');
  await user.click(screen.getByRole('button', { name: 'Size' }));
  expect(address).toBe('/things?sort=size');

  await user.type(screen.getByRole('searchbox', { name: 'Search things' }), 'ac');
  expect(address).toBe('/things?sort=size');
  await vi.waitFor(() => expect(address).toBe('/things?sort=size&q=ac'));
});

test('an empty table and an empty search have their own messages', () => {
  show(noRows);
  expect(screen.getByText('No things yet.')).toBeVisible();
});

test('a search with no matches says so', () => {
  show(noRows, '/things?q=zzz');
  expect(screen.getByText('No things match your search.')).toBeVisible();
});

test('clicking a row opens its record, but its menu does not', async () => {
  const user = show(someRows);
  await user.click(screen.getByRole('button', { name: 'Actions for Beta' }));
  await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
  expect(address).toBe('/things');

  await user.click(screen.getByText('9'));
  expect(address).toBe('/things/2');
});
