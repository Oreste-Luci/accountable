import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { formatMoney } from '@/shared/format';
import { LoadState } from '@/shared/ui/LoadState';
import { Panel } from '@/shared/ui/Panel';
import { RecordColumns } from '@/shared/ui/RecordColumns';
import { RecordHeader } from '@/shared/ui/RecordHeader';
import { RelatedList } from '@/shared/ui/RelatedList';
import { Select } from '@/shared/ui/Select';
import { Timeline } from '../activities/Timeline';
import { useChangeStage, useDeal, type Deal } from './api';
import { CloseDate } from './CloseDate';
import { DealForm } from './DealForm';
import styles from './DealPage.module.css';
import { DeleteDeal } from './DeleteDeal';
import { LateBadge } from './StageBadge';
import { STAGES } from './stages';

const STAGE_OPTIONS = STAGES.map(({ key, name }) => ({ value: key, label: name }));

export function DealPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: deal, error } = useDeal(id);
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null);
  const close = () => setOpen(null);

  if (!deal || error) return <LoadState what="Deal" error={error} />;

  return (
    <>
      <RecordHeader
        section={{ label: 'Deals', to: '/deals' }}
        name={deal.name}
        badges={deal.is_late && <LateBadge />}
        facts={[
          { label: 'Stage', value: <StageControl deal={deal} /> },
          { label: 'Value', value: <span className="mono">{formatMoney(deal.value)}</span> },
          { label: 'Probability', value: <span className="mono">{deal.probability}%</span> },
          {
            label: 'Expected revenue',
            value: <span className="mono">{formatMoney(deal.expected_revenue)}</span>,
          },
          { label: 'Close date', value: <CloseDate date={deal.close_date} isLate={deal.is_late} hideBadge /> },
        ]}
        onEdit={() => setOpen('edit')}
        onDelete={() => setOpen('delete')}
      />
      <RecordColumns>
        <Panel title="Linked records">
          <RelatedList
            empty=""
            items={[
              {
                to: `/organizations/${deal.organization_id}`,
                name: deal.organization_name,
                detail: 'Organization',
              },
              {
                to: `/contacts/${deal.main_contact_id}`,
                name: deal.main_contact_name,
                detail: 'Main contact',
              },
            ]}
          />
        </Panel>
        <Timeline record={{ type: 'deal', id: deal.id, name: deal.name }} />
      </RecordColumns>
      {open === 'edit' && <DealForm deal={deal} onClose={close} />}
      {open === 'delete' && (
        <DeleteDeal deal={deal} onDeleted={() => navigate('/deals')} onClose={close} />
      )}
    </>
  );
}

function StageControl({ deal }: { deal: Deal }) {
  const change = useChangeStage(deal.id);
  return (
    <Select
      aria-label="Stage"
      className={styles.stage}
      value={change.isPending ? change.variables : deal.stage}
      options={STAGE_OPTIONS}
      disabled={change.isPending}
      onChange={(stage) => change.mutate(stage)}
    />
  );
}
