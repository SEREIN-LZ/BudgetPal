import { CalendarDays, ChevronDown, Plus, Upload } from 'lucide-react';
import { BrandMark } from './Brand.jsx';

const TITLES = {
  overview: '概览',
  details: '明细',
  insights: '洞察',
  budget: '预算',
};

export default function Topbar({ page, monthKey, onMonthChange, onImport, onAdd }) {
  return (
    <header className="content-top">
      <div className="content-heading">
        <span className="mobile-brand" aria-hidden="true">
          <BrandMark size={18} />
        </span>
        <h1 className="content-title">{TITLES[page] || '概览'}</h1>
      </div>
      <div className="content-actions">
        <label className="month-chip">
          <CalendarDays size={15} strokeWidth={1.7} />
          <input
            type="month"
            value={monthKey}
            onChange={(event) => onMonthChange(event.target.value)}
            aria-label="选择月份"
          />
          <ChevronDown size={13} strokeWidth={1.7} className="month-chevron" />
        </label>
        <button className="btn btn-ghost" type="button" onClick={onImport} aria-label="导入账单">
          <Upload size={15} strokeWidth={1.8} />
          <span>导入账单</span>
        </button>
        <button className="btn btn-primary" type="button" onClick={onAdd} aria-label="记一笔">
          <Plus size={16} strokeWidth={1.9} />
          <span>记一笔</span>
        </button>
      </div>
    </header>
  );
}
