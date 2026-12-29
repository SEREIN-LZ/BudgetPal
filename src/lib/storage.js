import { normalizeCategory } from './categories.js';
import { toMonthKey } from './date.js';
import { roundMoney, uid } from './utils.js';

export const STORAGE_KEY = 'yueyu.ledger.v1';

function normalizeTransaction(transaction) {
  return {
    id: transaction.id || uid(),
    date: transaction.date || '',
    merchant: String(transaction.merchant || '未命名消费').trim(),
    note: String(transaction.note || '').trim(),
    amount: roundMoney(transaction.amount),
    category: normalizeCategory(
      transaction.category,
      transaction.merchant || '',
      transaction.note || ''
    ),
    source: transaction.source || 'manual',
    recurring: Boolean(transaction.recurring),
    importBatch: transaction.importBatch || undefined,
    externalId: transaction.externalId || undefined,
    createdAt: transaction.createdAt || new Date().toISOString(),
  };
}

function normalizeData(data) {
  if (!data || typeof data !== 'object') return null;
  const transactions = Array.isArray(data.transactions)
    ? data.transactions
        .filter(
          (transaction) =>
            transaction &&
            transaction.date &&
            Number.isFinite(Number(transaction.amount)) &&
            Number(transaction.amount) > 0
        )
        .map(normalizeTransaction)
    : [];
  const budgets = {};
  if (data.budgets && typeof data.budgets === 'object') {
    for (const [monthKey, value] of Object.entries(data.budgets)) {
      const amount = Number(value);
      if (Number.isFinite(amount) && amount > 0) budgets[monthKey] = amount;
    }
  }
  const currentMonth = toMonthKey();
  if (!budgets[currentMonth]) budgets[currentMonth] = 4000;

  return {
    version: 1,
    seeded: Boolean(data.seeded),
    transactions,
    budgets,
  };
}

export function loadLedgerData() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = normalizeData(JSON.parse(raw));
      if (parsed && parsed.seeded) return parsed;
    }
  } catch {
    // Corrupted local data should not stop the app from opening.
  }
  return null;
}

export function saveLedgerData(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // The app stays usable even if a browser refuses localStorage.
  }
}


