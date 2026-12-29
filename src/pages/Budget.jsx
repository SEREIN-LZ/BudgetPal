import { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  RotateCcw,
  Trash2,
  Wallet,
} from 'lucide-react';
import { projectedSpend } from '../lib/analytics.js';
import { monthLabel, toDateKey } from '../lib/date.js';
import { formatMoney, formatPercent, safeFileBase } from '../lib/utils.js';
import { BudgetRing } from '../components/Charts.jsx';

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv(transactions, monthKey) {
  const rows = [
    ['日期', '商户', '备注', '分类', '金额', '来源'],
    ...transactions.map((transaction) => [
      transaction.date,
      transaction.merchant,
      transaction.note || '',
      transaction.category,
      transaction.amount.toFixed(2),
      transaction.source || 'manual',
    ]),
  ];
  const text = rows
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
  downloadBlob(
    `${safeFileBase(`月余明细-${monthKey}`)}.csv`,
    new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' })
  );
}

function exportJson(transactions, budgets) {
  const payload = {
    app: '月余',
    exportedAt: new Date().toISOString(),
    version: 1,
    budgets,
    transactions,
  };
  downloadBlob(
    `${safeFileBase(`月余备份-${toDateKey()}`)}.json`,
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
  );
}

export default function BudgetPage({
  monthKey,
  budget,
  overview,
  transactions,
  budgets,
  today,
  onBudgetChange,
  onResetDemo,
  onClearAll,
}) {
  const [budgetInput, setBudgetInput] = useState(String(budget));
  const [error, setError] = useState('');

  useEffect(() => {
    setBudgetInput(String(budget));
    setError('');
  }, [budget, monthKey]);

  const forecast = projectedSpend(transactions, monthKey, today);
  const monthTransactions = transactions.filter((transaction) =>
    transaction.date.startsWith(monthKey)
  );

  function handleBudgetSubmit(event) {
    event.preventDefault();
    const amount = Number(budgetInput);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('预算需要是大于 0 的数字。');
      return;
    }
    setError('');
    onBudgetChange(monthKey, Math.round(amount * 100) / 100);
  }

  const forecastLabel = overview.isFuture
    ? '本月还没开始'
    : overview.isCurrent
      ? '按目前节奏，月底预计'
      : '本月最终支出';
  const paceText = overview.isFuture
    ? '开始记录后，这里会按每天的花费速度估算月底。'
    : overview.isCurrent
      ? forecast.projected > budget
        ? `比预算高 ${formatMoney(forecast.projected - budget)}。最后 ${overview.daysRemaining} 天每天控制在 ${formatMoney(overview.dailyAllowance || 0)} 内，可以守住预算。`
        : `比预算少 ${formatMoney(Math.max(budget - forecast.projected, 0))}。最后 ${overview.daysRemaining} 天每天可花约 ${formatMoney(overview.dailyAllowance || 0)}。`
      : overview.remaining >= 0
        ? `这个月守住了预算，最终比预算少 ${formatMoney(overview.remaining)}。`
        : `这个月超出预算 ${formatMoney(Math.abs(overview.remaining))}。`;

  return (
    <div className="budget-page">
      <div className="budget-top">
        <section className="budget-hero">
          <div className="budget-hero-copy">
            <span className="eyebrow">{monthLabel(monthKey)}预算</span>
            <div className="budget-figure">{formatMoney(budget, 0)}</div>
            <form className="budget-edit" onSubmit={handleBudgetSubmit}>
              <label htmlFor="budget-input">每月预算</label>
              <div className="budget-input">
                <span>¥</span>
                <input
                  id="budget-input"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="decimal"
                  value={budgetInput}
                  onChange={(event) => setBudgetInput(event.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-small btn-primary">
                保存
              </button>
            </form>
            {error ? <div className="form-error">{error}</div> : null}
            <div className="budget-progress">
              <div className="progress">
                <span
                  className={`progress-fill ${overview.progress > 100 ? 'progress-over' : ''}`}
                  style={{ width: `${Math.min(Math.max(overview.progress, 0), 100)}%` }}
                />
              </div>
              <div className="progress-meta">
                <span>已用 {formatPercent(overview.progress, 1)}</span>
                <span>已花 {formatMoney(overview.total)}</span>
              </div>
            </div>
          </div>
          <BudgetRing progress={overview.progress}>
            <strong>{formatPercent(overview.progress, 0)}</strong>
            <span>预算已用</span>
          </BudgetRing>
          <div className="hero-orb" aria-hidden="true" />
        </section>

        <section className="panel pace-card">
          <div className="panel-head">
            <h2>本月节奏</h2>
            <span className="panel-note">{overview.daysRemaining} 天</span>
          </div>
          <div className="pace-label">{forecastLabel}</div>
          <div className="pace-amount">{formatMoney(forecast.projected)}</div>
          <p className="pace-text">{paceText}</p>
          <div className="pace-stats">
            <div>
              <span>日均</span>
              <strong>{formatMoney(forecast.dailyAverage)}</strong>
            </div>
            <div>
              <span>每天可花</span>
              <strong>
                {overview.daysRemaining > 0 ? formatMoney(overview.dailyAllowance || 0) : '—'}
              </strong>
            </div>
          </div>
        </section>
      </div>

      <div className="budget-metrics">
        <div className="panel budget-metric">
          <span className="metric-icon">
            <Wallet size={18} strokeWidth={1.6} />
          </span>
          <span>本月已花</span>
          <strong>{formatMoney(overview.total)}</strong>
          <small>{overview.count} 笔</small>
        </div>
        <div className="panel budget-metric">
          <span className="metric-icon">
            <span className="metric-dot" style={{ background: 'var(--accent)' }} />
          </span>
          <span>剩余</span>
          <strong>
            {overview.remaining >= 0 ? formatMoney(overview.remaining) : `-${formatMoney(Math.abs(overview.remaining))}`}
          </strong>
          <small>{overview.remaining >= 0 ? '还在预算内' : '已经超出预算'}</small>
        </div>
        <div className="panel budget-metric">
          <span className="metric-icon">
            <span className="metric-dot" style={{ background: 'var(--ink)' }} />
          </span>
          <span>最大分类</span>
          <strong>{overview.topCategory?.name || '—'}</strong>
          <small>
            {overview.topCategory?.value
              ? `${formatMoney(overview.topCategory.value)} · ${formatPercent(overview.topCategory.pct, 1)}`
              : '还没有数据'}
          </small>
        </div>
      </div>

      <section className="panel data-panel">
        <div className="panel-head">
          <h2>数据</h2>
          <span className="panel-note">{transactions.length} 笔</span>
        </div>
        <div className="data-panel-body">
          <p>
            所有账单只保存在这个浏览器里。可以导出账本 JSON 或本月 CSV，也可以重新载入一套示例数据。
          </p>
          <div className="data-actions">
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => exportCsv(monthTransactions, monthKey)}
            >
              <FileText size={15} strokeWidth={1.7} />
              导出本月 CSV
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => exportJson(transactions, budgets)}
            >
              <Download size={15} strokeWidth={1.7} />
              导出 JSON
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={onResetDemo}>
              <RotateCcw size={15} strokeWidth={1.7} />
              重置示例数据
            </button>
            <button type="button" className="btn btn-ghost btn-small btn-ghost-danger" onClick={onClearAll}>
              <Trash2 size={15} strokeWidth={1.7} />
              清空账单
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
