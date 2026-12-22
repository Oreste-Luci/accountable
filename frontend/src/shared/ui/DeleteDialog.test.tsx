import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { expect, test, vi } from 'vitest';
import { DeleteDialog, type DeleteCheck } from './DeleteDialog';

function show(name: string, check: DeleteCheck | undefined) {
  const onDelete = vi.fn();
  const onClose = vi.fn();
  render(
    <MemoryRouter>
      <DeleteDialog
        name={name}
        check={check}
        blockedMessage="Move or delete these first:"
        linkTo={(blocker) => `/${blocker.type}s/${blocker.id}`}
        isDeleting={false}
        onDelete={onDelete}
        onClose={onClose}
      />
    </MemoryRouter>,
  );
  return { onDelete, onClose, user: userEvent.setup() };
}

const blockers = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    type: 'deal',
    id: index + 1,
    name: `Deal ${index + 1}`,
  }));

test('asks first, and deletes only when told to', async () => {
  const { onDelete, onClose, user } = show('Acme Ltd', { blocking: [], activity_count: 0 });
  expect(screen.getByRole('heading', { name: 'Delete Acme Ltd?' })).toBeVisible();
  expect(screen.getByText("This can't be undone.")).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onDelete).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalled();

  await user.click(screen.getByRole('button', { name: 'Delete' }));
  expect(onDelete).toHaveBeenCalledOnce();
});

test.each([
  [1, '1 activity or follow-up will be deleted too.'],
  [6, '6 activities and follow-ups will be deleted too.'],
])('says that %i activities will go', (activity_count, message) => {
  show('Jane Smith', { blocking: [], activity_count });
  expect(screen.getByText(new RegExp(message))).toBeVisible();
});

test('a blocked delete lists what is in the way, and offers no Delete button', () => {
  show('Acme Ltd', { blocking: blockers(3), activity_count: 0 });
  expect(screen.getByText('Move or delete these first:')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Deal 2' })).toHaveAttribute('href', '/deals/2');
  expect(screen.queryByText(/more$/)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
});

test('a long list stops at 10 and counts the rest', () => {
  show('Acme Ltd', { blocking: blockers(22), activity_count: 0 });
  expect(screen.getAllByRole('link')).toHaveLength(10);
  expect(screen.getByText('and 12 more')).toBeVisible();
});

test('nothing can be deleted until the check is back', () => {
  show('Acme Ltd', undefined);
  expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
});
