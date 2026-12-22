import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  type DotItemDotProps,
  type TooltipContentProps,
} from 'recharts';
import { formatCompact, formatMoney, formatMonth } from '@/shared/format';
import type { Month } from './api';
import styles from './Charts.module.css';

const TICK = { fontSize: 11, fontFamily: 'var(--sans)' };
const NUMBER_TICK = { fontSize: 11, fontFamily: 'var(--mono)' };

/** Revenue won per month, for the dark panel. */
export function RevenueChart({ months }: { months: Month[] }) {
  const highest = Math.max(...months.map(({ revenue }) => revenue));
  const peak = highest > 0 ? months.findIndex(({ revenue }) => revenue === highest) : -1;
  return (
    <ChartWithTable
      label="Revenue won by month"
      rows={months.map(({ month, revenue }) => [formatMonth(month, true), formatMoney(revenue)])}
    >
      <AreaChart
        responsive
        className={styles.onDark}
        style={{ width: '100%', height: 300 }}
        data={months}
        margin={{ top: 24, right: 24, bottom: 0, left: 0 }}
      >
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--sea-green)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--sea-green)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="rgba(205, 216, 219, 0.16)" />
        <XAxis
          dataKey="month"
          tickFormatter={(month: string) => formatMonth(month)}
          interval={0}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ ...TICK, fill: 'var(--sea-mist)' }}
          padding={{ left: 32, right: 32 }}
        />
        <YAxis
          width={48}
          tickFormatter={formatCompact}
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          tick={{ ...NUMBER_TICK, fill: 'var(--sea-mist)' }}
        />
        <Tooltip
          cursor={{ stroke: 'rgba(205, 216, 219, 0.5)' }}
          content={(props) => <MonthTooltip {...props} describe={({ revenue }) => formatMoney(revenue)} />}
        />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="var(--sea-green)"
          strokeWidth={2.5}
          fill="url(#revenue-fill)"
          fillOpacity={1}
          isAnimationActive={false}
          activeDot={{ r: 5, fill: 'var(--sea-green)', stroke: 'var(--midnight)', strokeWidth: 2 }}
          dot={(props) => <MonthDot key={props.index} {...props} peak={peak} last={months.length - 1} />}
        />
      </AreaChart>
    </ChartWithTable>
  );
}

/** Marks the best month, with its figure, and this month. The others have no dot. */
function MonthDot({
  cx,
  cy,
  index,
  peak,
  last,
  value,
}: DotItemDotProps & { peak: number; last: number }) {
  if ((index !== peak && index !== last) || cx === undefined || cy === undefined) return null;
  return (
    <g>
      <circle cx={cx} cy={cy} r={5} fill="var(--sea-green)" stroke="var(--midnight)" strokeWidth={2} />
      {index === peak && (
        <text x={cx} y={cy - 12} textAnchor="middle" className={styles.peak}>
          USD {formatCompact(Number(Array.isArray(value) ? value[1] : value))}
        </text>
      )}
    </g>
  );
}

export function DealsWonChart({ months }: { months: Month[] }) {
  return (
    <ChartWithTable
      label="Deals won by month"
      rows={months.map(({ month, deals }) => [formatMonth(month, true), String(deals)])}
    >
      <BarChart
        responsive
        className={styles.chart}
        style={{ width: '100%', height: 262 }}
        data={months}
        margin={{ top: 20, right: 12, bottom: 0, left: 0 }}
        barCategoryGap="22%"
      >
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis
          dataKey="month"
          // The first letter. The tooltip has the full name.
          tickFormatter={(month: string) => formatMonth(month)[0]}
          interval={0}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ ...TICK, fill: 'var(--muted)' }}
        />
        <YAxis
          width={36}
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          tick={{ ...NUMBER_TICK, fill: 'var(--muted)' }}
        />
        <Tooltip
          cursor={{ fill: 'var(--well)' }}
          content={(props) => <MonthTooltip {...props} describe={({ deals }) => countDeals(deals)} />}
        />
        <Bar
          dataKey="deals"
          fill="var(--cerulean)"
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartWithTable>
  );
}

export function countDeals(count: number): string {
  return `${count} ${count === 1 ? 'deal' : 'deals'}`;
}

interface MonthTooltipProps extends Partial<TooltipContentProps> {
  describe: (month: Month) => string;
}

function MonthTooltip({ active, payload, describe }: MonthTooltipProps) {
  const month = payload?.[0]?.payload as Month | undefined;
  if (!active || !month) return null;
  return <ChartTooltip name={formatMonth(month.month, true)} text={describe(month)} />;
}

export function ChartTooltip({ name, text }: { name: string; text: string }) {
  return (
    <div className={styles.tooltip}>
      <p>{name}</p>
      <p className="mono">{text}</p>
    </div>
  );
}

interface ChartWithTableProps {
  label: string;
  rows: string[][];
  children: ReactNode;
}

/** A chart, with the same figures in a table for screen readers. */
export function ChartWithTable({ label, rows, children }: ChartWithTableProps) {
  return (
    <div className={styles.box}>
      {children}
      <table className={styles.table}>
        <caption>{label}</caption>
        <tbody>
          {rows.map(([name, ...cells]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {cells.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
