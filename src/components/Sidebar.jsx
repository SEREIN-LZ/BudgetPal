import {
  ArrowRight,
  ChartNoAxesColumn,
  LayoutGrid,
  List,
  ScanLine,
  Target,
} from 'lucide-react';
import Brand from './Brand.jsx';
import { formatMoney } from '../lib/utils.js';

export const NAV_ITEMS = [
  { id: 'overview', label: '概览', icon: LayoutGrid },
  { id: 'details', label: '明细', icon: List },
  { id: 'insights', label: '洞察', icon: ChartNoAxesColumn },
  { id: 'budget', label: '预算', icon: Target },
];

export default function Sidebar({
  page,
  onNavigate,
  subscriptionCount,
  subscriptionTotal,
  onScan,
}) {
  return (
    <aside className="sidebar">
      <Brand />
      <nav className="sidenav" aria-label="主导航">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`side-link ${page === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={page === item.id ? 'page' : undefined}
            >
              <Icon size={19} strokeWidth={1.7} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="side-footer">
        <div className="sub-card">
          <div className="sub-head">
            <span>订阅</span>
            <span className="sub-count">{subscriptionCount} 项</span>
          </div>
          <div className="sub-amount">
            {formatMoney(subscriptionTotal, 0)}
            <span>/ 月</span>
          </div>
        </div>
        <button className="side-scan" type="button" onClick={onScan}>
          <span className="scan-badge">
            <ScanLine size={17} strokeWidth={1.8} />
          </span>
          <span>拍小票记账</span>
          <ArrowRight size={16} className="side-scan-arrow" />
        </button>
      </div>
    </aside>
  );
}
