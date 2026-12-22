import { Funnel, FunnelChart, Tooltip, Trapezoid } from 'recharts';
import { formatMoney } from '@/shared/format';
import { Panel } from '@/shared/ui/Panel';
import { stageDetails } from '../deals/stages';
import type { FunnelStage } from './api';
import { ChartTooltip, countDeals } from './Charts';
import styles from './SalesFunnel.module.css';

export function SalesFunnel({ stages }: { stages: FunnelStage[] }) {
  const total = stages[0].value;
  const bands = stages.map((band) => ({ ...band, fill: stageDetails(band.stage).color }));
  return (
    <Panel title="Sales funnel" aside="Value that reached each stage, last 12 months">
      {total === 0 ? (
        <p className={styles.empty}>No deals added in the last 12 months.</p>
      ) : (
        <div className={styles.columns}>
          <FunnelChart
            responsive
            style={{ width: '100%', height: 260 }}
            margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <Tooltip
              content={({ active, payload }) => {
                const band = payload?.[0]?.payload as FunnelStage | undefined;
                if (!active || !band) return null;
                return (
                  <ChartTooltip
                    name={stageDetails(band.stage).name}
                    text={`${formatMoney(band.value)} · ${countDeals(band.count)}`}
                  />
                );
              }}
            />
            <Funnel
              dataKey="value"
              data={bands}
              stroke="var(--panel)"
              strokeWidth={2}
              lastShapeType="rectangle"
              // Won narrows a little too, so the funnel doesn't end in a box.
              shape={(band) => (
                <Trapezoid
                  {...band}
                  lowerWidth={band.payload.stage === 'won' ? band.upperWidth * 0.9 : band.lowerWidth}
                />
              )}
              isAnimationActive={false}
            />
          </FunnelChart>
          <dl className={styles.list}>
            {stages.map(({ stage, value, count }, index) => (
              <div key={stage} data-testid={`funnel-${stage}`}>
                <dt>
                  <span className={styles.dot} style={{ background: stageDetails(stage).color }} />
                  {stageDetails(stage).name}
                </dt>
                <dd>
                  <span className="mono">{formatMoney(value)}</span>
                  <span className={styles.share}>
                    ·{' '}
                    {index === 0 ? countDeals(count) : `${Math.round((value / total) * 100)}%`}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Panel>
  );
}
