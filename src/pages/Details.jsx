import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { CATEGORIES, categoryColor } from '../lib/categories.js';
import { dateLabel, monthLabel } from '../lib/date.js';
import { formatMoney } from '../lib/utils.js';

function groupByDate(transactions) {
  const groups = new Map();
  for (const transaction of transactions) {
    if (!groups.has(transaction.date)) groups.set(transaction.date, []);
    groups.get(transaction.date).push(transaction);
  }
  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, items]) => ({
      date,
      items: items.sort((a, b) => b.amount - a.amount),
      total: items.reduce((total, item) => total + item.amount, 0),
    }));
}

export default function DetailsPage({
  monthKey,
  transactions,
  onEdit,
  onDelete,
  onAdd,
  onImport,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('全部');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactions
      .filter((transaction) => {
        if (category !== '全部' && transaction.category !== category) return false;
        if (!query) return true;
        return `${transaction.merchant} ${transaction.note || ''} ${transaction.category} ${transaction.date}`
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [category, search, transactions]);

  const groups = useMemo(() => groupByDate(filtered), [filtered]);
  const total = filtered.reduce((value, transaction) => value + transaction.amount, 0);
  const hasMonthData = transactions.length > 0;

  return (
    <div className="details-page">
      <div className="details-overview">
        <div>
          <div className="eyebrow">{monthLabel(monthKey)}</div>
          <div className="details-count">
            {filtered.length} 笔
            <span>{formatMoney(total)}</span>
          </div>
        </div>
        {hasMonthData ? (
          <div className="details-tools">
            <label className="search-box">
              <Search size={16} strokeWidth={1.7} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="搜商户、备注或分类"
                aria-label="搜索明细"
              />
              {search ? (
                <button type="button" onClick={() => setSearch('')} aria-label="清除搜索">
                  <X size={14} />
                </button>
              ) : null}
            </label>
            <div className="category-filter" role="group" aria-label="按分类筛选">
              <button
                type="button"
                className={`filter-chip ${category === '全部' ? 'active' : ''}`}
                onClick={() => setCategory('全部')}
              >
                全部
              </button>
              {CATEGORIES.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className={`filter-chip ${category === item.name ? 'active' : ''}`}
                  onClick={() => setCategory(item.name)}
                >
                  <span
                    className="filter-dot"
                    style={{ background: categoryColor(item.name) }}
                    aria-hidden="true"
                  />
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {!hasMonthData ? (
        <div className="panel empty-details">
          <div className="empty-details-icon">
            <Upload size={26} strokeWidth={1.4} />
          </div>
          <h2>这个月还没有记录</h2>
          <p>导入一份账单，或先记一笔，明细会出现在这里。</p>
          <div className="empty-actions">
            <button type="button" className="btn btn-ghost" onClick={onImport}>
              <Upload size={15} />
              导入账单
            </button>
            <button type="button" className="btn btn-primary" onClick={onAdd}>
              <Plus size={15} />
              记一笔
            </button>
          </div>
        </div>
      ) : null}

      {hasMonthData && groups.length === 0 ? (
        <div className="panel empty-details empty-details-small">
          <h2>没有匹配的记录</h2>
          <p>换一个关键词，或者清除筛选再看。</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setSearch('');
              setCategory('全部');
            }}
          >
            清除筛选
          </button>
        </div>
      ) : null}

      {groups.length > 0 ? (
        <div className="tx-groups">
          {groups.map((group) => (
            <section className="tx-group" key={group.date}>
              <div className="tx-group-head">
                <span>{dateLabel(group.date)}</span>
                <span>{formatMoney(group.total)}</span>
              </div>
              <div className="tx-group-list">
                {group.items.map((transaction) => (
                  <div className="tx-row" key={transaction.id} data-testid="tx-row">
                    <span
                      className="tx-cat-mark"
                      style={{ background: categoryColor(transaction.category) }}
                      aria-hidden="true"
                    />
                    <div className="tx-main">
                      <strong>{transaction.merchant}</strong>
                      <span className="tx-note">
                        {transaction.note || '未写备注'}
                        {transaction.source === 'ocr' ? <em>截图识别</em> : null}
                        {transaction.source === 'csv' ? <em>导入</em> : null}
                      </span>
                    </div>
                    <span className="category-pill">{transaction.category}</span>
                    <span className="tx-amount">−{formatMoney(transaction.amount)}</span>
                    <div className="tx-actions">
                      <button
                        type="button"
                        onClick={() => onEdit(transaction)}
                        aria-label={`编辑 ${transaction.merchant}`}
                        title="编辑"
                      >
                        <Pencil size={15} strokeWidth={1.7} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(transaction)}
                        aria-label={`删除 ${transaction.merchant}`}
                        title="删除"
                        className="danger"
                      >
                        <Trash2 size={15} strokeWidth={1.7} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </div>
  );
}
