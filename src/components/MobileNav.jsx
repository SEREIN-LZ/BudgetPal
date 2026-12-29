import { NAV_ITEMS } from './Sidebar.jsx';
import { ScanLine } from 'lucide-react';

function NavButton({ item, page, onNavigate }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      className={`mobile-nav-item ${page === item.id ? 'active' : ''}`}
      onClick={() => onNavigate(item.id)}
      aria-current={page === item.id ? 'page' : undefined}
    >
      <Icon size={20} strokeWidth={1.7} />
      <span>{item.label}</span>
    </button>
  );
}

export default function MobileNav({ page, onNavigate, onScan }) {
  return (
    <nav className="mobile-nav" aria-label="移动端主导航">
      {NAV_ITEMS.slice(0, 2).map((item) => (
        <NavButton key={item.id} item={item} page={page} onNavigate={onNavigate} />
      ))}
      <button
        type="button"
        className="mobile-nav-item mobile-nav-scan"
        onClick={onScan}
        aria-label="拍小票记账"
      >
        <ScanLine size={20} strokeWidth={1.8} />
        <span>拍小票</span>
      </button>
      {NAV_ITEMS.slice(2).map((item) => (
        <NavButton key={item.id} item={item} page={page} onNavigate={onNavigate} />
      ))}
    </nav>
  );
}
