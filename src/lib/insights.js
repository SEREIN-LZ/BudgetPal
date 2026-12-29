import { addMonths, dateLabel, isCurrentMonth, monthNumberLabel } from './date.js';
import {
  buildMonthOverview,
  categoryChange,
  projectedSpend,
  recentWindowComparison,
} from './analytics.js';
import { formatMoney, formatPercent, roundMoney } from './utils.js';

function spendTrendSentence(overview) {
  if (!overview.previousTotal) return '';
  if (overview.delta === 0) return '与上月支出持平';
  const word = overview.delta > 0 ? '多' : '少';
  return `比上月${word}花 ${formatMoney(Math.abs(overview.delta))}（${overview.deltaPct > 0 ? '+' : ''}${formatPercent(overview.deltaPct, 1)}）`;
}

function buildSuggestions(overview, transactions, monthKey, budget, today) {
  const suggestions = [];

  if (overview.isCurrent && overview.total > 0) {
    const forecast = projectedSpend(transactions, monthKey, today);
    if (overview.daysRemaining > 0) {
      const over = forecast.projected - budget;
      if (over > 0) {
        suggestions.push({
          id: 'budget',
          label: '预算',
          title: '月底可能会略超预算',
          text: `按当前节奏，月底预计支出 ${formatMoney(forecast.projected)}，比预算高 ${formatMoney(over)}。最后 ${overview.daysRemaining} 天每天花不超过 ${formatMoney(overview.dailyAllowance || 0)}，就可以把总支出控制在预算内。`,
        });
      } else {
        suggestions.push({
          id: 'budget',
          label: '预算',
          title: '预算还在轨道上',
          text: `按当前节奏，月底预计支出 ${formatMoney(forecast.projected)}，比预算少 ${formatMoney(Math.max(-over, 0))}。最后 ${overview.daysRemaining} 天每天可花约 ${formatMoney(overview.dailyAllowance || 0)}。`,
        });
      }
    }
  } else if (!overview.isCurrent && !overview.isFuture && overview.total > 0) {
    suggestions.push({
      id: 'budget',
      label: '预算',
      title: overview.remaining >= 0 ? '这个月守住了预算' : '这个月超出了预算',
      text:
        overview.remaining >= 0
          ? `${monthNumberLabel(monthKey)}预算执行率 ${formatPercent(overview.progress, 1)}，最终比预算少 ${formatMoney(overview.remaining)}。`
          : `${monthNumberLabel(monthKey)}预算执行率 ${formatPercent(overview.progress, 1)}，最终比预算多 ${formatMoney(Math.abs(overview.remaining))}。`,
    });
  }

  if (overview.milkTea.count > 0) {
    const milkTea = overview.milkTea;
    const changeText =
      milkTea.previousTotal > 0
        ? `，比上月${milkTea.changePct >= 0 ? '多' : '少'} ${formatPercent(Math.abs(milkTea.changePct), 0)}`
        : '';
    suggestions.push({
      id: 'habit',
      label: '小习惯',
      title: `奶茶 ${milkTea.count} 杯，${formatMoney(milkTea.total)}`,
      text: `平均每杯 ${formatMoney(milkTea.average)}${changeText}。如果少喝 3 杯，大约能省 ${formatMoney(roundMoney(milkTea.average * 3))}，不影响偶尔的开心。`,
    });
  } else if (overview.topCategory && overview.topCategory.value > 0) {
    const top = overview.topCategory;
    suggestions.push({
      id: 'habit',
      label: '分类',
      title: `${top.name}是本月最大支出`,
      text: `${top.name}花了 ${formatMoney(top.value)}，占总支出 ${formatPercent(top.pct, 1)}。可以先用周预算把它拆开，花完就停。`,
    });
  }

  if (overview.subscriptions.length > 0) {
    const total = overview.subscriptions.reduce((value, subscription) => value + subscription.amount, 0);
    const next = [...overview.subscriptions].sort((a, b) => a.nextDate.localeCompare(b.nextDate))[0];
    suggestions.push({
      id: 'subscription',
      label: '订阅',
      title: `${overview.subscriptions.length} 项订阅，每月 ${formatMoney(total)}`,
      text: `一年大约 ${formatMoney(total * 12)}。下一次扣款是 ${dateLabel(next.nextDate)}，续费前可以花一分钟确认还在不在用。`,
    });
  }

  const anomaly = overview.anomalies[0];
  if (anomaly) {
    suggestions.push({
      id: 'anomaly',
      label: '异常',
      title: `有一笔 ${formatMoney(anomaly.amount)} 需要多看一眼`,
      text: `这笔消费属于${anomaly.category}，${anomaly.reason}。如果是一次性的大额，比如份子钱，下次可以提前从分类预算里预留，避免挤占日常开销。`,
    });
  }

  if (suggestions.length < 2 && overview.isCurrent && overview.daysRemaining > 0) {
    suggestions.push({
      id: 'rhythm',
      label: '节奏',
      title: '给最后几天留一点余量',
      text: `当前每天平均支出 ${formatMoney(overview.dailyAverage)}。最后 ${overview.daysRemaining} 天把日均控制在 ${formatMoney(overview.dailyAllowance || 0)}，会轻松很多。`,
    });
  }

  return suggestions.slice(0, 4);
}

export function buildMonthlyInsights(transactions, monthKey, budget = 4000, today = new Date()) {
  const overview = buildMonthOverview(transactions, monthKey, budget, today);
  const monthName = monthNumberLabel(monthKey);
  const hasData = overview.total > 0;

  if (!hasData) {
    return {
      overview,
      empty: true,
      headline: `${monthName}还没有支出记录`,
      lede: overview.isFuture
        ? '这个月还没开始，等第一笔消费出现后，这里会自动生成总结。'
        : '导入账单或记一笔，月余会把钱花在哪里、超没超预算、哪些订阅在扣费，一次说清楚。',
      suggestions: [],
    };
  }

  const bits = [];
  bits.push(
    `${monthName}共支出 ${formatMoney(overview.total)}${overview.previousTotal ? `，${spendTrendSentence(overview)}` : ''}，预算执行 ${formatPercent(overview.progress, 1)}。`
  );
  if (overview.topCategory) {
    bits.push(
      `${overview.topCategory.name}是最大项，占 ${formatPercent(overview.topCategory.pct, 1)}${overview.milkTea.count > 0 ? `；奶茶 ${overview.milkTea.count} 杯共 ${formatMoney(overview.milkTea.total)}` : ''}。`
    );
  }
  if (overview.anomalies.length > 0) {
    bits.push(`有 ${overview.anomalies.length} 笔消费明显高于同分类日常单笔，值得多看一眼。`);
  } else {
    bits.push('这个月没有明显偏离日常的异常单笔。');
  }

  const headline =
    overview.previousTotal > 0
      ? overview.delta === 0
        ? `${monthName}的支出与上月持平`
        : `${monthName}比上月${overview.delta > 0 ? '多' : '少'}花了 ${formatMoney(Math.abs(overview.delta))}`
      : `${monthName}一共花了 ${formatMoney(overview.total)}`;

  const recent = recentWindowComparison(transactions, monthKey, today);
  const topChange = categoryChange(transactions, monthKey);

  return {
    overview,
    empty: false,
    headline,
    lede: bits.join(''),
    suggestions: buildSuggestions(overview, transactions, monthKey, budget, today),
    recent,
    topChange,
    nextMonthKey: addMonths(monthKey, 1),
    isCurrent: isCurrentMonth(monthKey, today),
  };
}
