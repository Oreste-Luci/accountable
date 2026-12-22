import { useSearchParams } from 'react-router';

export interface TableParams {
  q: string;
  sort: string;
  dir: 'asc' | 'desc';
  page: number;
}

/** A table's search, sort and page, kept in the address so a refresh or Back keeps them. */
export function useTableParams(sortable: readonly string[]) {
  const [search, setSearch] = useSearchParams();

  const sort = search.get('sort') ?? '';
  const page = Number(search.get('page'));
  const params: TableParams = {
    q: search.get('q') ?? '',
    sort: sortable.includes(sort) ? sort : 'name',
    dir: search.get('dir') === 'desc' ? 'desc' : 'asc',
    page: Number.isInteger(page) && page > 0 && page <= 1_000_000 ? page : 1,
  };

  /** Anything but a new page starts again from page 1. */
  function change(changes: Record<string, string | number>, options?: { replace?: boolean }) {
    setSearch((previous) => {
      const next = new URLSearchParams(previous);
      if (!('page' in changes)) next.delete('page');
      for (const [key, value] of Object.entries(changes)) {
        const isDefault =
          value === '' ||
          (key === 'sort' && value === 'name') ||
          (key === 'dir' && value === 'asc') ||
          (key === 'page' && value === 1);
        if (isDefault) next.delete(key);
        else next.set(key, String(value));
      }
      return next;
    }, options);
  }

  return { params, search, change };
}
