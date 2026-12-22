import { formatMoney } from '@/shared/format';
import { stageDetails, type Stage } from './stages';
import styles from './StageBar.module.css';

interface Props {
  stages: { stage: Stage; value: number }[];
  /** Lists the stages in two rows, for a narrow space. */
  isNarrow?: boolean;
}

/** One bar split by stage, with each stage's name and value under it. For dark panels. */
export function StageBar({ stages, isNarrow }: Props) {
  return (
    <div className={styles.box}>
      <div className={styles.bar} aria-hidden="true">
        {stages.map(
          ({ stage, value }) =>
            value > 0 && (
              <span
                key={stage}
                style={{ flexGrow: value, background: stageDetails(stage).color }}
              />
            ),
        )}
      </div>
      <dl className={isNarrow ? `${styles.legend} ${styles.narrow}` : styles.legend}>
        {stages.map(({ stage, value }) => (
          <div key={stage}>
            <dt>
              <span className={styles.dot} style={{ background: stageDetails(stage).color }} />
              {stageDetails(stage).name}
            </dt>
            <dd className="mono">{formatMoney(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
