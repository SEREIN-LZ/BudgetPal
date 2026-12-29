import { useId } from 'react';
import { formatMoney } from '../lib/utils.js';

function smoothLine(points) {
  if (points.length < 2) return '';
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] || points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function DonutChart({ categories, total, label = '本月支出' }) {
  const r = 64;
  const circumference = 2 * Math.PI * r;
  const gap = 5;
  let start = 0;
  const segments = categories
    .filter((category) => category.value > 0)
    .map((category) => {
      const length = (category.pct / 100) * circumference;
      const dash = Math.max(length - gap, 1.5);
      const offset = start;
      start += length;
      return (
        <circle
          key={category.key}
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke={`var(--cat-${category.key})`}
          strokeWidth="17"
          strokeDasharray={`${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}`}
          strokeDashoffset={-offset}
          transform="rotate(-90 80 80)"
        />
      );
    });

  return (
    <div className="donut" role="img" aria-label={`${label} ${formatMoney(total)}`}>
      <svg className="donut-svg" viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--donut-track)" strokeWidth="17" />
        {segments}
      </svg>
      <div className="donut-center">
        <strong>{formatMoney(total, 0)}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function DailyArea({ data, monthKey, accent = '#D6B46C' }) {
  const gradientId = useId().replace(/:/g, '');
  const width = 700;
  const height = 196;
  const top = 40;
  const bottom = 12;
  const max = Math.max(...data.map((item) => item.amount), 1);
  const left = 2;
  const right = 2;
  const innerWidth = width - left - right;
  const innerHeight = height - top - bottom;
  const points = data.map((item, index) => ({
    x: left + (index / Math.max(data.length - 1, 1)) * innerWidth,
    y: top + innerHeight * (1 - item.amount / max),
  }));
  const line = smoothLine(points);
  const area = `${line} L${points[points.length - 1]?.x ?? left} ${height - bottom} L${left} ${
    height - bottom
  } Z`;
  const peak = data.reduce(
    (result, item) => (item.amount > result.amount ? item : result),
    data[0] || { amount: 0, day: 1 }
  );
  const peakPoint = points[peak.day - 1] || points[0];
  const grid = [0.25, 0.5, 0.75].map((fraction) => (
    <line
      key={fraction}
      className="chart-grid"
      x1={left}
      x2={width - right}
      y1={top + innerHeight * fraction}
      y2={top + innerHeight * fraction}
    />
  ));
  const monthNumber = String(monthKey || '').slice(5, 7);

  return (
    <>
      <div className="trend-chart">
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={accent} stopOpacity=".5" />
              <stop offset="1" stopColor={accent} stopOpacity=".04" />
            </linearGradient>
          </defs>
          {grid}
          {data.some((item) => item.amount > 0) ? (
            <>
              <path d={area} fill={`url(#${gradientId})`} />
              <path
                d={line}
                fill="none"
                stroke="#1c1a16"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <line
                className="peak-line"
                x1={peakPoint.x}
                x2={peakPoint.x}
                y1={peakPoint.y}
                y2={height - bottom}
                vectorEffect="non-scaling-stroke"
              />
              <circle
                cx={peakPoint.x}
                cy={peakPoint.y}
                r="5"
                fill={accent}
                stroke="#1c1a16"
                strokeWidth="2.2"
                vectorEffect="non-scaling-stroke"
              />
            </>
          ) : null}
        </svg>
        {peak.amount > 0 ? (
          <div className="peak-label">
            {monthNumber}.{String(peak.day).padStart(2, '0')}
            <span>{formatMoney(peak.amount, 0)}</span>
          </div>
        ) : (
          <div className="chart-empty">这个月还没有支出</div>
        )}
      </div>
      <div className="chart-axis">
        {[1, 8, 15, 22, null].map((day, index) => {
          const actualDay = day ?? data.length;
          return (
            <span key={index}>
              {String(monthNumber || '12')}.{String(actualDay).padStart(2, '0')}
            </span>
          );
        })}
      </div>
    </>
  );
}

function WeeklyBars({ data, weekly }) {
  const width = 700;
  const height = 196;
  const top = 34;
  const bottom = 0;
  const max = Math.max(...data.map((item) => item.value), 1);
  const innerHeight = height - top - bottom;
  const slot = width / Math.max(data.length, 1);
  const barWidth = Math.min(78, slot * 0.58);
  const gradientId = useId().replace(/:/g, '');
  const peak = data.reduce(
    (result, item) => (item.value > result.value ? item : result),
    data[0] || { value: 0, label: '', start: 1, end: 1 }
  );
  const grid = [0.25, 0.5, 0.75].map((fraction) => (
    <line
      key={fraction}
      className="chart-grid"
      x1="0"
      x2={width}
      y1={top + innerHeight * fraction}
      y2={top + innerHeight * fraction}
    />
  ));

  return (
    <>
      <div className="trend-chart">
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F0D493" stopOpacity="1" />
              <stop offset="1" stopColor="#D6AF61" stopOpacity=".65" />
            </linearGradient>
          </defs>
          {grid}
          {data.map((item, index) => {
            const barHeight = Math.max((item.value / max) * innerHeight, item.value > 0 ? 3 : 0);
            if (!barHeight) return null;
            const x = slot * index + (slot - barWidth) / 2;
            const isPeak = item.value === peak.value && peak.value > 0;
            return (
              <rect
                key={item.label}
                x={x}
                y={height - barHeight}
                width={barWidth}
                height={barHeight}
                rx="14"
                fill={isPeak ? `url(#${gradientId})` : '#D6AF61'}
                opacity={isPeak ? 1 : 0.6}
              />
            );
          })}
        </svg>
        {peak.value > 0 ? (
          <div className="peak-label">
            高峰周<span>{formatMoney(peak.value, 0)}</span>
          </div>
        ) : (
          <div className="chart-empty">这个月还没有支出</div>
        )}
      </div>
      <div className="chart-axis chart-axis-5">
        {weekly.map((week) => (
          <span key={week.label}>{week.label}</span>
        ))}
      </div>
    </>
  );
}

export function TrendChart({ daily, weekly, monthKey, mode = 'daily' }) {
  return (
    <section className="trend-chart-wrap" aria-label={mode === 'weekly' ? '每周支出趋势' : '每日支出趋势'}>
      {mode === 'weekly' ? (
        <WeeklyBars data={weekly} weekly={weekly} />
      ) : (
        <DailyArea data={daily} monthKey={monthKey} />
      )}
    </section>
  );
}

export function BudgetRing({ progress, children }) {
  const value = Math.max(0, Math.min(progress, 100));
  const radius = 57;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="budget-ring" role="img" aria-label={`预算已用 ${progress.toFixed(1)}%`}>
      <svg viewBox="0 0 150 150" aria-hidden="true">
        <circle cx="75" cy="75" r={radius} fill="none" stroke="var(--ring-track)" strokeWidth="11" />
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={`${(circumference * value) / 100} ${circumference}`}
          transform="rotate(-90 75 75)"
        />
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  );
}
