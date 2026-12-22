import { Link } from 'react-router';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Panel } from '@/shared/ui/Panel';

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <Panel>
        <p>
          There's nothing at this address. <Link to="/">Go to the dashboard</Link>
        </p>
      </Panel>
    </>
  );
}
