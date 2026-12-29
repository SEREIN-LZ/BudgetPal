import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildMonthOverview } from './lib/analytics.js';
import { monthOf, toMonthKey } from './lib/date.js';
import { DEFAULT_BUDGET, createSeedData } from './lib/seed.js';
import { loadLedgerData, saveLedgerData } from './lib/storage.js';
import { uid } from './lib/utils.js';
import Sidebar from './components/Sidebar.jsx';
import Topbar from './components/Topbar.jsx';
import MobileNav from './components/MobileNav.jsx';
import Toast from './components/Toast.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import TransactionModal from './components/TransactionModal.jsx';
import ImportModal from './components/ImportModal.jsx';
import ScanModal from './components/ScanModal.jsx';
import OverviewPage from './pages/Overview.jsx';
import DetailsPage from './pages/Details.jsx';
import InsightsPage from './pages/Insights.jsx';
import BudgetPage from './pages/Budget.jsx';

const PAGES = ['overview', 'details', 'insights', 'budget'];
const PAGE_TITLES = {
  overview: '概览',
  details: '明细',
  insights: '洞察',
  budget: '预算',
};

export default function App() {
  const today = useMemo(() => new Date(), []);
  const [data, setData] = useState(() => loadLedgerData() || createSeedData(new Date()));
  const [page, setPage] = useState('overview');
  const [monthKey, setMonthKey] = useState(() => {
    const currentMonth = toMonthKey();
    if (data.transactions.some((transaction) => transaction.date.startsWith(currentMonth))) {
      return currentMonth;
    }
    const months = [...new Set(data.transactions.map((transaction) => transaction.date.slice(0, 7)))]
      .filter(Boolean)
      .sort();
    return months.at(-1) || currentMonth;
  });
  const [transactionModal, setTransactionModal] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    saveLedgerData(data);
  }, [data]);

  useEffect(() => {
    document.title = `月余 · ${PAGE_TITLES[page] || '记账'}`;
  }, [page]);

  const budget = data.budgets[monthKey] ?? DEFAULT_BUDGET;
  const overview = useMemo(
    () => buildMonthOverview(data.transactions, monthKey, budget, today),
    [data.transactions, monthKey, budget, today]
  );

  const showToast = useCallback((message, options = {}) => {
    setToast({ message, ...options });
  }, []);

  const navigate = useCallback((nextPage) => {
    if (!PAGES.includes(nextPage)) return;
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  function openNewTransaction() {
    setTransactionModal({ transaction: null, key: `new-${Date.now()}` });
  }

  function openEditTransaction(transaction) {
    setTransactionModal({ transaction, key: transaction.id });
  }

  function saveTransaction(payload) {
    const now = new Date().toISOString();
    let saved;

    if (payload.id) {
      saved = { ...payload, updatedAt: now };
      setData((previous) => ({
        ...previous,
        transactions: previous.transactions.map((transaction) =>
          transaction.id === payload.id ? saved : transaction
        ),
      }));
      showToast('这笔已经更新');
    } else {
      saved = {
        ...payload,
        id: uid(),
        source: payload.source || 'manual',
        createdAt: now,
      };
      setData((previous) => ({
        ...previous,
        transactions: [saved, ...previous.transactions],
      }));
      showToast(payload.source === 'ocr' ? '识别结果已入账' : '已经记下这笔');
    }

    const targetMonth = monthOf(saved.date);
    if (targetMonth) setMonthKey(targetMonth);
    setTransactionModal(null);
    setScanOpen(false);
  }

  function handleDeleteTransaction(transaction) {
    setData((previous) => ({
      ...previous,
      transactions: previous.transactions.filter((item) => item.id !== transaction.id),
    }));
    showToast(`已删除「${transaction.merchant}」`, {
      action: {
        label: '撤销',
        onClick: () =>
          setData((previous) => ({
            ...previous,
            transactions: previous.transactions.some((item) => item.id === transaction.id)
              ? previous.transactions
              : [transaction, ...previous.transactions],
          })),
      },
      duration: 7000,
    });
  }

  function handleImportConfirm(result) {
    const importBatch = result.report.batchId;
    setData((previous) => ({
      ...previous,
      transactions: [...previous.transactions, ...result.transactions],
    }));
    const targetMonth = result.report.dateRange?.max
      ? monthOf(result.report.dateRange.max)
      : monthKey;
    if (targetMonth) setMonthKey(targetMonth);
    setImportOpen(false);
    showToast(`已导入 ${result.transactions.length} 笔`, {
      action: {
        label: '撤销导入',
        onClick: () =>
          setData((previous) => ({
            ...previous,
            transactions: previous.transactions.filter(
              (transaction) => transaction.importBatch !== importBatch
            ),
          })),
      },
      duration: 9000,
    });
  }

  function handleBudgetChange(targetMonth, amount) {
    setData((previous) => ({
      ...previous,
      budgets: { ...previous.budgets, [targetMonth]: amount },
    }));
    showToast('预算已更新');
  }

  function handleResetDemo() {
    setConfirm({
      title: '重置示例数据？',
      description:
        '这会覆盖当前账单和预算，恢复成当前月与前两个月的演示账本。已添加的真实记录也不会保留。',
      confirmLabel: '重置',
      tone: 'danger',
      onConfirm: () => {
        setData(createSeedData(new Date()));
        setMonthKey(toMonthKey());
        setPage('overview');
        setConfirm(null);
        showToast('已恢复示例数据');
      },
    });
  }

  function handleClearAll() {
    setConfirm({
      title: '清空所有账单？',
      description:
        '会删除全部交易记录，但保留预算设置。这个操作无法撤销；如果需要留档，先在预算页导出备份。',
      confirmLabel: '清空',
      tone: 'danger',
      onConfirm: () => {
        setData((previous) => ({ ...previous, transactions: [] }));
        setConfirm(null);
        showToast('账单已清空');
      },
    });
  }

  const subscriptionTotal = overview.subscriptions.reduce(
    (value, subscription) => value + subscription.amount,
    0
  );

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        onNavigate={navigate}
        subscriptionCount={overview.subscriptions.length}
        subscriptionTotal={subscriptionTotal}
        onScan={() => setScanOpen(true)}
      />

      <div className="app-main">
        <Topbar
          page={page}
          monthKey={monthKey}
          onMonthChange={(nextMonth) => {
            if (nextMonth) setMonthKey(nextMonth);
          }}
          onImport={() => setImportOpen(true)}
          onAdd={openNewTransaction}
        />
        <main className="page-content">
          <div className="page-enter" key={`${page}-${monthKey}`}>
            {page === 'overview' ? (
              <OverviewPage
                overview={overview}
                transactions={data.transactions}
                monthKey={monthKey}
                budget={budget}
                today={today}
                onNavigate={navigate}
              />
            ) : null}
            {page === 'details' ? (
              <DetailsPage
                monthKey={monthKey}
                transactions={overview.transactions}
                onEdit={openEditTransaction}
                onDelete={handleDeleteTransaction}
                onAdd={openNewTransaction}
                onImport={() => setImportOpen(true)}
              />
            ) : null}
            {page === 'insights' ? (
              <InsightsPage
                transactions={data.transactions}
                monthKey={monthKey}
                budget={budget}
                today={today}
              />
            ) : null}
            {page === 'budget' ? (
              <BudgetPage
                monthKey={monthKey}
                budget={budget}
                overview={overview}
                transactions={data.transactions}
                budgets={data.budgets}
                today={today}
                onBudgetChange={handleBudgetChange}
                onResetDemo={handleResetDemo}
                onClearAll={handleClearAll}
              />
            ) : null}
          </div>
        </main>
      </div>

      <MobileNav page={page} onNavigate={navigate} onScan={() => setScanOpen(true)} />

      {transactionModal ? (
        <TransactionModal
          key={transactionModal.key}
          selectedMonth={monthKey}
          transaction={transactionModal.transaction}
          onClose={() => setTransactionModal(null)}
          onSubmit={saveTransaction}
        />
      ) : null}

      {importOpen ? (
        <ImportModal
          selectedMonth={monthKey}
          transactions={data.transactions}
          onClose={() => setImportOpen(false)}
          onConfirm={handleImportConfirm}
        />
      ) : null}

      {scanOpen ? (
        <ScanModal
          transactions={data.transactions}
          onClose={() => setScanOpen(false)}
          onSave={saveTransaction}
        />
      ) : null}

      {confirm ? (
        <ConfirmDialog
          title={confirm.title}
          description={confirm.description}
          confirmLabel={confirm.confirmLabel}
          tone={confirm.tone}
          onConfirm={confirm.onConfirm}
          onClose={() => setConfirm(null)}
        />
      ) : null}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
