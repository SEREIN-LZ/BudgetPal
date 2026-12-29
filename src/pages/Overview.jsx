import { useState } from 'react';
import {
  BookOpen,
  Gamepad2,
  Gift,
  Package,
  TrainFront,
  TriangleAlert,
  Utensils,
} from 'lucide-react';
import { categoryKey } from '../lib/categories.js';
import { formatMoney, formatNumber, formatPercent } from '../lib/utils.js';
import { DonutChart, TrendChart } from '../components/Charts.jsx';
import QueryCard from '../components/QueryCard.jsx';

const CATEGORY_ICONS = {
  food: Utensils,
  transport: TrainFront,
  study: BookOpen,
  fun: Gamepad2,
  social: Gift,
  other: Package,
};

function amountParts(value) {
  const [whole, cents = '00'] = Number(value || 0).toFixed(2).split('.');
  return { whole: formatNumber(Number(whole), 0), cents };
}

function Hero({ overview }) {
  const { whole, cents } = amountParts(overview.total);
  const remainingPositive = overview.remaining >= 0;
  const progress = Math.max(overview.progress, 0);
  const hint = overview.isFuture
    ? '这个月还没开始'
    : overview.daysRemaining > 0
      ? `剩余 ${overview.daysRemaining} 天 · 每天可花 ${formatMoney(overview.dailyAllowance || 0, 0)}`
      : '本月已结束';

  return (
    <section className="hero">
      <div className="hero-head">
        <span className="eyebrow">本月支出</span>
        <span className="hero-budget">预算 {formatMoney(overview.budget, 0)}</span>
      </div>
      <div className="hero-amount">
        <span className="currency">¥</span>
        {whole}
        <span className="cents">.{cents}</span>
      </div>
      <div className="hero-hint">
        <span>{hint}</span>
        {!remainingPositive ? (
          <>
            <i />
            <span className="hero-over">超出预算 {formatMoney(Math.abs(overview.remaining))}</span>
          </>
        ) : null}
      </div>
      <div className="hero-progress">
        <div className="progress">
          <span
            className={`progress-fill ${overview.progress > 100 ? 'progress-over' : ''}`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
        <div className="progress-meta">
          <span>已用 {formatPercent(overview.progress, 1)}</span>
          <span>
            {remainingPositive
              ? `还剩 ${formatMoney(overview.remaining)}`
              : `超支 ${formatMoney(Math.abs(overview.remaining))}`}
          </span>
        </div>
      </div>
      <div className="hero-orb" aria-hidden="true" />
    </section>
  );
}

function CategoryPanel({ overview }) {
  return (
    <section className="panel category">
      <div className="panel-head">
        <h2>分类占比</h2>
        <span className="panel-note">6 类</span>
      </div>
      <div className="category-body">
        <DonutChart
          categories={overview.categoryBreakdown}
          total={overview.total}
          label="本月支出"
        />
        <div className="legend">
          {overview.categoryBreakdown.map((category) => (
            <div className="legend-row" key={category.name}>
              <span
                className="legend-dot"
                style={{ background: `var(--cat-${category.key})` }}
                aria-hidden="true"
              />
              <span className="legend-name">{category.name}</span>
              <span className="legend-value">{formatPercent(category.pct, 1)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TrendPanel({ overview, monthKey }) {
  const [mode, setMode] = useState('daily');
  return (
    <section className="panel trend">
      <div className="panel-head">
        <h2>{mode === 'weekly' ? '每周支出' : '每日支出'}</h2>
        <div className="seg" role="group" aria-label="趋势维度">
          <button
            className={mode === 'daily' ? 'active' : ''}
            type="button"
            onClick={() => setMode('daily')}
            aria-pressed={mode === 'daily'}
          >
            日
          </button>
          <button
            className={mode === 'weekly' ? 'active' : ''}
            type="button"
            onClick={() => setMode('weekly')}
            aria-pressed={mode === 'weekly'}
          >
            周
          </button>
        </div>
      </div>
      <TrendChart
        daily={overview.dailySeries}
        weekly={overview.weeklySeries}
        monthKey={monthKey}
        mode={mode}
      />
    </section>
  );
}

function RankingPanel({ overview, onNavigate }) {
  const max = overview.ranked[0]?.value || 1;
  return (
    <section className="panel ranking">
      <div className="panel-head">
        <h2>分类排行</h2>
        {overview.total > 0 ? (
          <button type="button" className="panel-link" onClick={() => onNavigate('details')}>
            全部明细
          </button>
        ) : null}
      </div>
      {overview.total > 0 ? (
        <div className="rank-list">
          {overview.ranked.map((category) => (
            <div className="rank-row" key={category.name}>
              <div className="rank-head">
                <span className="rank-name">{category.name}</span>
                <span className="rank-amount">{formatMoney(category.value)}</span>
              </div>
              <div className="rank-track">
                <span
                  className="rank-fill"
                  style={{
                    width: `${Math.max((category.value / max) * 100, category.value ? 3 : 0)}%`,
                    background: `var(--cat-${category.key})`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel-empty">
          <span>还没有支出记录</span>
        </div>
      )}
    </section>
  );
}

function AnomalyPanel({ overview, onNavigate }) {
  const anomalies = overview.anomalies.slice(0, 2);
  return (
    <section className="panel anomaly">
      <div className="panel-head">
        <h2>异常消费</h2>
        <span className="panel-note">
          {overview.anomalies.length > 0 ? `${overview.anomalies.length} 笔` : '暂无'}
        </span>
      </div>
      {anomalies.length > 0 ? (
        <>
          <div className="anomaly-list">
            {anomalies.map((anomaly) => {
              const Icon = CATEGORY_ICONS[categoryKey(anomaly.category)] || TriangleAlert;
              return (
                <article className="anomaly-item" key={anomaly.id}>
                  <div className="anomaly-top">
                    <span className="anomaly-cat">
                      {anomaly.category} · {anomaly.merchant}
                    </span>
                    <span className="anomaly-icon">
                      <Icon size={14} strokeWidth={1.7} />
                    </span>
                  </div>
                  <div className="anomaly-amount">{formatMoney(anomaly.amount)}</div>
                  <div className="anomaly-note">
                    <span>{anomaly.date.slice(5).replace('-', '.')}</span>
                    {anomaly.reason}
                  </div>
                </article>
              );
            })}
          </div>
          {overview.anomalies.length > 2 ? (
            <button className="panel-more" type="button" onClick={() => onNavigate('insights')}>
              还有 {overview.anomalies.length - 2} 笔，去洞察看全部
            </button>
          ) : null}
        </>
      ) : (
        <div className="panel-empty">
          <span>本月没有需要特别留意的大额单笔</span>
        </div>
      )}
    </section>
  );
}

export default function OverviewPage({
  overview,
  transactions,
  monthKey,
  budget,
  today,
  onNavigate,
}) {
  return (
    <div className="overview-grid dash-grid">
      <Hero overview={overview} />
      <CategoryPanel overview={overview} />
      <TrendPanel overview={overview} monthKey={monthKey} />
      <RankingPanel overview={overview} onNavigate={onNavigate} />
      <AnomalyPanel overview={overview} onNavigate={onNavigate} />
      <QueryCard transactions={transactions} monthKey={monthKey} budget={budget} today={today} />
    </div>
  );
}
