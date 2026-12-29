import { CATEGORIES, inferCategory } from './categories.js';
import {
  addMonths,
  addMonthsToDate,
  daysInMonth,
  elapsedDaysInMonth,
  isCurrentMonth,
  isFutureMonth,
  monthLabel,
  monthOf,
  remainingDaysInMonth,
} from './date.js';
import { median, roundMoney, sum } from './utils.js';

export function transactionsForMonth(transactions, monthKey) {
  return transactions
    .filter((transaction) => monthOf(transaction.date) === monthKey)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function monthlyTotal(transactions, monthKey) {
  return roundMoney(sum(transactionsForMonth(transactions, monthKey).map((tx) => tx.amount)));
}

export function categoryTotals(transactions) {
  const totals = Object.fromEntries(CATEGORIES.map((category) => [category.name, 0]));
  for (const transaction of transactions) {
    const category = CATEGORIES.some((item) => item.name === transaction.category)
      ? transaction.category
      : inferCategory(transaction.merchant, transaction.note);
    totals[category] = roundMoney((totals[category] || 0) + transaction.amount);
  }
  return totals;
}

export function buildCategoryBreakdown(transactions) {
  const totals = categoryTotals(transactions);
  const total = sum(Object.values(totals));
  return CATEGORIES.map((category) => ({
    ...category,
    value: roundMoney(totals[category.name] || 0),
    pct: total > 0 ? ((totals[category.name] || 0) / total) * 100 : 0,
  }));
}

export function buildDailySeries(transactions, monthKey) {
  const totals = new Map();
  for (const transaction of transactionsForMonth(transactions, monthKey)) {
    totals.set(transaction.date, (totals.get(transaction.date) || 0) + transaction.amount);
  }
  return Array.from({ length: daysInMonth(monthKey) }, (_, index) => {
    const day = index + 1;
    const date = `${monthKey}-${String(day).padStart(2, '0')}`;
    return {
      day,
      date,
      amount: roundMoney(totals.get(date) || 0),
    };
  });
}

export function buildWeeklySeries(transactions, monthKey) {
  const daily = buildDailySeries(transactions, monthKey);
  const weeks = [];
  for (let start = 1; start <= daily.length; start += 7) {
    const end = Math.min(start + 6, daily.length);
    const items = daily.filter((item) => item.day >= start && item.day <= end);
    weeks.push({
      label: `${start}–${end}`,
      value: roundMoney(sum(items.map((item) => item.amount))),
      partial: end - start < 6,
      start,
      end,
    });
  }
  return weeks;
}

export function findPeakDay(series) {
  return series.reduce(
    (peak, item) => (item.amount > peak.amount ? item : peak),
    series[0] || { amount: 0, day: 1, date: '' }
  );
}

function subscriptionHint(value) {
  const text = String(value || '').toLowerCase();
  return ['会员', '订阅', '云存储', '自动续费', '月卡', '年卡', 'icloud', 'netflix', 'spotify', 'premium', 'plus'].some(
    (word) => text.includes(word)
  );
}

/**
 * 订阅识别：同一商户、金额稳定、跨月重复出现，并且名称/备注带有订阅特征。
 * 只做识别与提醒，不代替任何取消操作。
 */
export function detectSubscriptions(transactions) {
  const groups = new Map();

  for (const transaction of [...transactions].sort((a, b) => a.date.localeCompare(b.date))) {
    if (!subscriptionHint(`${transaction.merchant} ${transaction.note || ''}`)) continue;
    const key = String(transaction.merchant || '').trim().toLowerCase();
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(transaction);
  }

  const subscriptions = [];

  for (const [key, entries] of groups) {
    const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
    const months = [...new Set(sorted.map((entry) => monthOf(entry.date)))];
    if (months.length < 2) continue;
    const amounts = sorted.map((entry) => Number(entry.amount));
    const anchor = median(amounts);
    if (!anchor) continue;
    const stable = sorted.filter((entry) => {
      const diff = Math.abs(entry.amount - anchor);
      return diff <= Math.max(1.5, anchor * 0.12);
    });
    const stableMonths = [...new Set(stable.map((entry) => monthOf(entry.date)))];
    if (stableMonths.length < 2) continue;
    const latest = stable[stable.length - 1];
    subscriptions.push({
      id: `sub-${key}`,
      name: latest.merchant,
      merchant: latest.merchant,
      amount: roundMoney(latest.amount),
      category: latest.category,
      lastDate: latest.date,
      nextDate: addMonthsToDate(latest.date, 1),
      months: stableMonths,
      occurrences: stable.map((entry) => entry.date),
      active: true,
    });
  }

  return subscriptions.sort((a, b) => b.amount - a.amount);
}

export function subscriptionsForMonth(subscriptions, monthKey) {
  return subscriptions.filter((subscription) =>
    subscription.occurrences.some((date) => monthOf(date) === monthKey)
  );
}

export function subscriptionTotal(subscriptions) {
  return roundMoney(sum(subscriptions.map((subscription) => subscription.amount)));
}

function isMilkTea(transaction) {
  return /奶茶/.test(`${transaction.merchant} ${transaction.note || ''}`);
}

export function milkTeaStats(transactions, monthKey) {
  const current = transactionsForMonth(transactions, monthKey).filter(isMilkTea);
  const previous = transactionsForMonth(transactions, addMonths(monthKey, -1)).filter(isMilkTea);
  const total = roundMoney(sum(current.map((tx) => tx.amount)));
  const previousTotal = roundMoney(sum(previous.map((tx) => tx.amount)));
  const count = current.length;
  return {
    total,
    count,
    average: count ? roundMoney(total / count) : 0,
    previousTotal,
    previousCount: previous.length,
    changePct:
      previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : total > 0 ? 100 : 0,
  };
}

/**
 * 异常识别：只把“大额 + 明显高于该分类日常单笔”的消费拎出来，避免把普通聚餐当异常。
 * 阈值：金额 ≥ ¥200，且 ≥ 近三月同分类单笔中位数的 2.2 倍；不把订阅本身算异常。
 */
export function detectAnomalies(transactions, monthKey) {
  const current = transactionsForMonth(transactions, monthKey).filter(
    (transaction) => !transaction.recurring && !subscriptionHint(transaction.merchant)
  );
  const medians = {};
  for (const category of CATEGORIES) {
    const amounts = transactions
      .filter((transaction) => transaction.category === category.name)
      .map((transaction) => Number(transaction.amount));
    medians[category.name] = median(amounts);
  }

  return current
    .map((transaction) => {
      const base = medians[transaction.category] || 0;
      const ratio = base > 0 ? transaction.amount / base : 0;
      return { transaction, base, ratio };
    })
    .filter(({ transaction, ratio }) => transaction.amount >= 200 && ratio >= 2.2)
    .sort((a, b) => b.transaction.amount - a.transaction.amount)
    .map(({ transaction, ratio }) => ({
      ...transaction,
      ratio: Number(ratio.toFixed(1)),
      reason:
        ratio > 0.5
          ? `约为同分类日常单笔的 ${ratio.toFixed(1)} 倍`
          : '单笔金额明显高于日常',
    }));
}

export function categoryComparison(transactions, monthKey) {
  const current = buildCategoryBreakdown(transactionsForMonth(transactions, monthKey));
  const previous = buildCategoryBreakdown(
    transactionsForMonth(transactions, addMonths(monthKey, -1))
  );
  return current.map((category, index) => ({
    ...category,
    previousValue: previous[index].value,
    delta: roundMoney(category.value - previous[index].value),
    deltaPct:
      previous[index].value > 0
        ? ((category.value - previous[index].value) / previous[index].value) * 100
        : category.value > 0
          ? 100
          : 0,
  }));
}

export function categoryChange(transactions, monthKey) {
  const comparison = categoryComparison(transactions, monthKey);
  const mostIncreased = [...comparison].sort((a, b) => b.delta - a.delta)[0] || null;
  const mostDecreased = [...comparison].sort((a, b) => a.delta - b.delta)[0] || null;
  return { mostIncreased, mostDecreased, comparison };
}

export function recentWindowComparison(transactions, monthKey, today = new Date()) {
  const monthTxs = transactionsForMonth(transactions, monthKey);
  const totalDays = daysInMonth(monthKey);
  const upto = isCurrentMonth(monthKey, today)
    ? Math.min(today.getDate(), totalDays)
    : isFutureMonth(monthKey, today)
      ? 0
      : totalDays;
  if (upto <= 0) {
    return { current: 0, previous: 0, delta: 0, pct: 0, days: { current: 0, previous: 0 } };
  }
  const currentStart = Math.max(1, upto - 6);
  const previousStart = Math.max(1, currentStart - 7);
  const currentEnd = upto;
  const previousEnd = currentStart - 1;
  const inRange = (transaction, start, end) => {
    const day = Number(transaction.date.slice(8, 10));
    return day >= start && day <= end;
  };
  const current = roundMoney(
    sum(monthTxs.filter((tx) => inRange(tx, currentStart, currentEnd)).map((tx) => tx.amount))
  );
  const previous = roundMoney(
    sum(
      previousEnd >= previousStart
        ? monthTxs.filter((tx) => inRange(tx, previousStart, previousEnd)).map((tx) => tx.amount)
        : []
    )
  );
  return {
    current,
    previous,
    delta: roundMoney(current - previous),
    pct: previous > 0 ? ((current - previous) / previous) * 100 : current > 0 ? 100 : 0,
    days: { current: currentEnd - currentStart + 1, previous: Math.max(previousEnd - previousStart + 1, 0) },
  };
}

export function projectedSpend(transactions, monthKey, today = new Date()) {
  const total = monthlyTotal(transactions, monthKey);
  const elapsed = elapsedDaysInMonth(monthKey, today);
  const totalDays = daysInMonth(monthKey);
  if (!isCurrentMonth(monthKey, today)) {
    return { projected: total, dailyAverage: elapsed ? total / elapsed : 0, elapsed };
  }
  const dailyAverage = elapsed ? total / elapsed : 0;
  const projected = roundMoney(total + dailyAverage * Math.max(totalDays - elapsed, 0));
  return { projected, dailyAverage: roundMoney(dailyAverage), elapsed };
}

export function monthName(monthKey) {
  const [, month] = String(monthKey).split('-').map(Number);
  return `${month}月`;
}

export function buildMonthOverview(transactions, monthKey, budget = 4000, today = new Date()) {
  const monthTxs = transactionsForMonth(transactions, monthKey);
  const total = roundMoney(sum(monthTxs.map((tx) => tx.amount)));
  const categoryBreakdown = buildCategoryBreakdown(monthTxs);
  const dailySeries = buildDailySeries(transactions, monthKey);
  const weeklySeries = buildWeeklySeries(transactions, monthKey);
  const previousTotal = monthlyTotal(transactions, addMonths(monthKey, -1));
  const daysRemaining = remainingDaysInMonth(monthKey, today);
  const remaining = roundMoney(budget - total);
  const progress = budget > 0 ? (total / budget) * 100 : 0;
  const allSubscriptions = detectSubscriptions(transactions);
  const subscriptions = subscriptionsForMonth(allSubscriptions, monthKey);
  const anomalies = detectAnomalies(transactions, monthKey);
  const peak = findPeakDay(dailySeries);
  const elapsed = elapsedDaysInMonth(monthKey, today);

  return {
    monthKey,
    monthLabel: monthLabel(monthKey),
    transactions: monthTxs,
    total,
    count: monthTxs.length,
    budget: roundMoney(budget),
    remaining,
    progress,
    daysRemaining,
    daysInMonth: daysInMonth(monthKey),
    elapsedDays: elapsed,
    dailyAverage: elapsed ? roundMoney(total / elapsed) : 0,
    dailyAllowance: daysRemaining > 0 ? roundMoney(Math.max(remaining, 0) / daysRemaining) : null,
    categoryBreakdown,
    ranked: [...categoryBreakdown].sort((a, b) => b.value - a.value),
    dailySeries,
    weeklySeries,
    peak,
    previousTotal,
    delta: roundMoney(total - previousTotal),
    deltaPct: previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : total > 0 ? 100 : 0,
    topCategory: [...categoryBreakdown].sort((a, b) => b.value - a.value)[0],
    subscriptions,
    allSubscriptions,
    anomalies,
    milkTea: milkTeaStats(transactions, monthKey),
    isCurrent: isCurrentMonth(monthKey, today),
    isFuture: isFutureMonth(monthKey, today),
  };
}

export function transactionsByMonth(transactions) {
  const months = {};
  for (const transaction of transactions) {
    const month = monthOf(transaction.date);
    if (!months[month]) months[month] = [];
    months[month].push(transaction);
  }
  return months;
}
