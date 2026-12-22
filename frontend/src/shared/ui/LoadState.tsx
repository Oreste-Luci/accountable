import { ApiError } from '@/shared/api';
import { PageHeader } from './PageHeader';
import { Panel } from './Panel';

/** What a record's page shows while there's no record to show. */
export function LoadState({ what, error }: { what: string; error: Error | null }) {
  if (!error) return null;
  const isMissing = error instanceof ApiError && [404, 422].includes(error.status);
  return (
    <>
      <PageHeader title={isMissing ? `${what} not found` : `Couldn't load this page`} />
      <Panel>
        <p>
          {isMissing
            ? 'It may have been deleted.'
            : 'Check that Accountable is still running, then refresh this page.'}
        </p>
      </Panel>
    </>
  );
}
