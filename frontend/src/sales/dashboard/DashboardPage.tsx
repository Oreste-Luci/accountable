import { Plus, StickyNote } from 'lucide-react';
import { useState } from 'react';
import { formatLongDate, todayIso } from '@/shared/format';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Panel } from '@/shared/ui/Panel';
import { ActivityForm } from '../activities/ActivityForm';
import { DealForm } from '../deals/DealForm';
import { useDashboard } from './api';
import { countDeals, DealsWonChart } from './Charts';
import styles from './DashboardPage.module.css';
import { FollowUpList } from './FollowUpList';
import { RecentActivity } from './RecentActivity';
import { SalesFunnel } from './SalesFunnel';
import { TopPanel } from './TopPanel';

export function DashboardPage() {
  const { data, isError } = useDashboard();
  const [open, setOpen] = useState<'activity' | 'deal' | null>(null);
  const close = () => setOpen(null);
  const dealsWon = data?.won.months.reduce((sum, { deals }) => sum + deals, 0) ?? 0;

  return (
    <>
      <PageHeader title="Dashboard" note={formatLongDate(todayIso())}>
        <Button onClick={() => setOpen('activity')}>
          <StickyNote size={16} />
          Log activity
        </Button>
        <Button look="primary" onClick={() => setOpen('deal')}>
          <Plus size={16} />
          Add deal
        </Button>
      </PageHeader>
      {isError && !data && (
        <Panel>Couldn't load the dashboard. Check that Accountable is still running.</Panel>
      )}
      {data && (
        <>
          <TopPanel open_deals={data.open_deals} won={data.won} />
          <div className={styles.charts}>
            <SalesFunnel stages={data.funnel} />
            <Panel title="Deals won by month" aside={`${countDeals(dealsWon)} in 12 months`}>
              <DealsWonChart months={data.won.months} />
            </Panel>
          </div>
          <div className={styles.lists}>
            <FollowUpList followUps={data.follow_ups} />
            <RecentActivity entries={data.recent} />
          </div>
        </>
      )}
      {open === 'activity' && <ActivityForm onClose={close} />}
      {open === 'deal' && <DealForm onClose={close} />}
    </>
  );
}
