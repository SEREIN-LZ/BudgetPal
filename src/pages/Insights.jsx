import { useMemo } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Coffee,
  Lightbulb,
  Minus,
  Repeat,
  Target,
  TriangleAlert,
} from 'lucide-react';
import { buildMonthlyInsights } from '../lib/insights.js';
import { categoryKey } from '../lib/categories.js';
import { dateLabel, monthNumberLabel } from '../lib/date.js';
import { formatMoney, formatPercent } from '../lib/utils.js';

const SUGGESTION_ICONS = {
  budget: Target,
  habit: Coffee,
  subscription: Repeat,
  anomaly: TriangleAlert,
  rhythm: Lightbulb,
};

function SuggestionCard({ suggestion }) {
  const Icon = SUGGESTION_ICONS[suggestion.id] || Lightbulb;
  return (
    <article className="suggestion-card">
      <div className="suggestion-top">
        <span className="suggestion-icon">
          <Icon size={17} strokeWidth={1.7} />
        </span>
        <span className="suggestion-label">{suggestion.label}</span>
      </div>
      <h3>{suggestion.title}</h3>
      <p>{suggestion.text}</p>
    </article>
  );
}

function SubscriptionsPanel({ overview }) {
  const subscriptions = overview.subscriptions;
  const total = subscriptions.reduce((value, item) => value + item.amount, 0);
  return (
    <section className="panel insight-panel subscriptions-panel">
      <div className="panel-head">
        <h2>订阅</h2>
        <span className="panel-note">{subscriptions.length} 项</span>
      </div>
      {subscriptions.length > 0 ? (
        <>
          <div className="sub-list">
            {subscriptions.map((subscription) => (
              <div className="sub-row" key={subscription.id}>
                <span
                  className="sub-row-dot"
                  style={{ background: `var(--cat-${categoryKey(subscription.category)})` }}
                  aria-hidden="true"
                />
                <div className="sub-row-name">
                  <strong>{subscription.name}</strong>
                  <span>下次 {dateLabel(subscription.nextDate)}</span>
                </div>
                <strong className="sub-row-amount">{formatMoney(subscription.amount)}</strong>
              </div>
            ))}
          </div>
          <div className="sub-summary">
            <span>每月 {formatMoney(total)}</span>
            <span>一年约 {formatMoney(total * 12)}</span>
          </div>
        </>
      ) : (
        <div className="panel-empty">
          <span>没有检测到跨月重复扣款的订阅。</span>
        </div>
      )}
    </section>
  );
}

function ComparisonPanel({ comparison, monthKey }) {
  const sorted = [...comparison]
    .filter((item) => item.value > 0 || item.previousValue > 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return (
    <section className="panel insight-panel comparison-panel">
      <div className="panel-head">
        <h2>与上月相比</h2>
        <span className="panel-note">{monthNumberLabel(monthKey)}</span>
      </div>
      {sorted.length > 0 ? (
        <div className="comparison-list">
          {sorted.map((item) => {
            const Direction = item.delta > 0 ? ArrowUpRight : item.delta < 0 ? ArrowDownRight : Minus;
            return (
              <div className="comparison-row" key={item.name}>
                <span className="comparison-name">
                  <i style={{ background: `var(--cat-${item.key})` }} aria-hidden="true" />
                  {item.name}
                </span>
                <span className="comparison-values">
                  <strong>{formatMoney(item.value, 0)}</strong>
                  <small>上月 {formatMoney(item.previousValue, 0)}</small>
                </span>
                <span className={`comparison-change ${item.delta > 0 ? 'up' : item.delta < 0 ? 'down' : ''}`}>
                  <Direction size={13} strokeWidth={1.8} />
                  {item.delta === 0
                    ? '持平'
                    : `${item.delta > 0 ? '+' : '−'}${formatMoney(Math.abs(item.delta), 0)}`}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="panel-empty">
          <span>上个月还没有记录，暂时没法比较。</span>
        </div>
      )}
    </section>
  );
}

function AnomaliesSection({ anomalies }) {
  return (
    <section className="insight-anomalies">
      <div className="section-heading">
        <h2>需要多看一眼</h2>
        <span>{anomalies.length} 笔</span>
      </div>
      {anomalies.length > 0 ? (
        <div className="insight-anomaly-grid">
          {anomalies.map((anomaly) => (
            <article className="anomaly-item insight-anomaly" key={anomaly.id}>
              <div className="anomaly-top">
                <span className="anomaly-cat">
                  {anomaly.date} · {anomaly.category}
                </span>
                <span className="anomaly-icon">
                  <TriangleAlert size={14} strokeWidth={1.7} />
                </span>
              </div>
              <div className="anomaly-title-row">
                <strong>{anomaly.merchant}</strong>
                <span>{formatMoney(anomaly.amount)}</span>
              </div>
              <div className="anomaly-note">{anomaly.reason}</div>
              {anomaly.note ? <div className="anomaly-note">{anomaly.note}</div> : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="panel-empty insight-empty">
          <span>这个月没有明显偏离日常的大额单笔。</span>
        </div>
      )}
    </section>
  );
}

export default function InsightsPage({ transactions, monthKey, budget, today }) {
  const insights = useMemo(
    () => buildMonthlyInsights(transactions, monthKey, budget, today),
    [transactions, monthKey, budget, today]
  );

  if (insights.empty) {
    return (
      <div className="insights-page">
        <div className="insight-empty-card">
          <span className="suggestion-icon">
            <Lightbulb size={19} strokeWidth={1.6} />
          </span>
          <h1>{insights.headline}</h1>
          <p>{insights.lede}</p>
        </div>
      </div>
    );
  }

  const { overview, recent } = insights;
  const recentTone = recent.delta > 0 ? 'up' : recent.delta < 0 ? 'down' : '';

  return (
    <div className="insights-page">
      <section className="insight-hero">
        <div className="insight-hero-copy">
          <span className="eyebrow">月度总结</span>
          <h1>{insights.headline}</h1>
          <p>{insights.lede}</p>
        </div>
        <div className="insight-hero-stats">
          <div>
            <span>预算执行</span>
            <strong>{formatPercent(overview.progress, 1)}</strong>
            <small>
              {overview.remaining >= 0
                ? `还剩 ${formatMoney(overview.remaining, 0)}`
                : `超出 ${formatMoney(Math.abs(overview.remaining), 0)}`}
            </small>
          </div>
          <div>
            <span>最大分类</span>
            <strong>{overview.topCategory?.name || '—'}</strong>
            <small>{formatPercent(overview.topCategory?.pct || 0, 1)}</small>
          </div>
          <div>
            <span>最近 7 天</span>
            <strong>{formatMoney(recent.current, 0)}</strong>
            <small className={recentTone}>
              {recent.previous > 0
                ? `比前 7 天${recent.delta > 0 ? '多' : recent.delta < 0 ? '少' : '持平'}${
                    recent.delta === 0 ? '' : ` ${formatPercent(Math.abs(recent.pct), 0)}`
                  }`
                : '还没有上一段数据'}
            </small>
          </div>
        </div>
        <div className="insight-hero-orb" aria-hidden="true" />
      </section>

      {insights.suggestions.length > 0 ? (
        <section className="insight-suggestions">
          <div className="section-heading">
            <h2>接下来可以怎么做</h2>
            <span>基于本月账单</span>
          </div>
          <div className="suggestion-grid">
            {insights.suggestions.map((suggestion) => (
              <SuggestionCard key={suggestion.id} suggestion={suggestion} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="insights-lower">
        <SubscriptionsPanel overview={overview} />
        <ComparisonPanel comparison={insights.topChange.comparison} monthKey={monthKey} />
      </div>

      <AnomaliesSection anomalies={overview.anomalies} />
    </div>
  );
}
