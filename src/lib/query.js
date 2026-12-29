import { CATEGORY_NAMES } from './categories.js';
import { addMonths, monthLabel } from './date.js';
import {
  buildMonthOverview,
  monthlyTotal,
  transactionsForMonth,
} from './analytics.js';
import { formatMoney, formatPercent, roundMoney, sum } from './utils.js';

export const SUGGESTED_QUESTIONS = [
  '这个月奶茶花了多少？',
  '这个月还剩多少？',
  '哪类花得最多？',
  '订阅每个月多少钱？',
];

const BASE_KEYWORDS = [
  '奶茶',
  '咖啡',
  '外卖',
  '火锅',
  '烧烤',
  '夜宵',
  '电影票',
  '电影',
  '游戏充值',
  '游戏',
  '视频会员',
  '音乐会员',
  '云存储',
  '地铁',
  '打车',
  '高铁',
  '课程',
  '书',
  '礼物',
  '份子钱',
  '红包',
  '手机充值',
  '日用品',
  '快递',
  '展览',
  '桌游',
  '剧本杀',
  '咖啡店',
  '早餐',
  '午餐',
  '晚餐',
];

const CATEGORY_SYNONYMS = [
  ['吃饭', '餐饮'],
  ['伙食', '餐饮'],
  ['吃喝', '餐饮'],
  ['出行', '交通'],
  ['交通', '交通'],
  ['学习', '学习'],
  ['娱乐', '娱乐'],
  ['人情', '人情'],
  ['其他', '其他'],
];

const KEYWORD_ALIASES = {
  咖啡: ['咖啡', '瑞幸', '星巴克', '拿铁', '美式'],
  奶茶: ['奶茶', '喜茶', '奈雪', '蜜雪', '一点点', '茶百道', '古茗'],
  外卖: ['外卖', '饿了么', '美团'],
  打车: ['打车', '滴滴', '出租', '高德'],
  电影: ['电影', '影城', '影院'],
  游戏: ['游戏', 'steam', 'switch'],
  书: ['书', '书店', '读书', '教材'],
  会员: ['会员', '视频会员', '音乐会员'],
  云存储: ['云存储', 'icloud'],
};

const COUNT_WORDS = /几笔|多少次|几次|几杯|数量|次数|几本|几张/;
const TOP_WORDS = /哪类|哪个分类|哪一类|最多|排行|花得最多|主要花在/;
const BUDGET_WORDS = /还剩|剩余|预算|可花|还能花|能花|余额|够不够|超支/;
const SUBSCRIPTION_WORDS = /订阅|自动续费|自动扣款|续费/;
const COMPARISON_WORDS = /比上月|比上个月|环比|多花|少花|涨了|降了|趋势/;
const TOTAL_WORDS = /一共|总共|总支出|花了多少|支出多少|消费多少/;

function findKeyword(question, transactions) {
  const pool = new Set(BASE_KEYWORDS);
  for (const transaction of transactions) {
    const merchant = String(transaction.merchant || '').trim();
    const note = String(transaction.note || '').trim();
    if (merchant.length >= 2) pool.add(merchant);
    if (note.length >= 2 && note.length <= 18) pool.add(note);
    for (const part of note.split(/[·,，、/／|｜\s]+/)) {
      if (part.length >= 2) pool.add(part);
    }
  }
  const matches = [...pool]
    .filter((keyword) => keyword && question.includes(keyword))
    .sort((a, b) => b.length - a.length);
  return matches[0] || '';
}

function findCategory(question) {
  for (const [word, category] of CATEGORY_SYNONYMS) {
    if (question.includes(word)) return category;
  }
  return CATEGORY_NAMES.find((name) => question.includes(name)) || '';
}

function resolveMonth(question, selectedMonth, today = new Date()) {
  // “比上月”是比较关系，不是账期；“上个月奶茶”才是账期。
  const scopeQuestion = question.replace(/比上个月|比上月|较上个月|较上月|和上个月相比|与上个月相比/g, '');
  if (/上上个月|前个月|两个月前/.test(scopeQuestion)) return addMonths(selectedMonth, -2);
  if (/这个月|本月|当月/.test(scopeQuestion)) return selectedMonth;
  if (/上个月|上月/.test(scopeQuestion)) return addMonths(selectedMonth, -1);
  if (/下个月|下月/.test(scopeQuestion)) return addMonths(selectedMonth, 1);

  const yearMonth = scopeQuestion.match(/(\d{4})\s*年?\s*(\d{1,2})\s*月/);
  if (yearMonth) {
    return `${yearMonth[1]}-${String(Number(yearMonth[2])).padStart(2, '0')}`;
  }
  const monthOnly = scopeQuestion.match(/(\d{1,2})\s*月/);
  if (monthOnly) {
    const year = selectedMonth.slice(0, 4) || String(today.getFullYear());
    return `${year}-${String(Number(monthOnly[1])).padStart(2, '0')}`;
  }
  return selectedMonth;
}

function entityText(transaction) {
  return `${transaction.merchant} ${transaction.note || ''}`.toLowerCase();
}

function filterEntity(transactions, { category, keyword }) {
  return transactions.filter((transaction) => {
    if (category && transaction.category !== category) return false;
    if (keyword) {
      const text = entityText(transaction);
      const aliases = KEYWORD_ALIASES[keyword] || [keyword];
      if (!aliases.some((alias) => text.includes(alias.toLowerCase()))) return false;
    }
    return true;
  });
}

function unitFor(keyword) {
  if (keyword.includes('奶茶')) return '杯';
  if (/电影|门票|车票|机票/.test(keyword)) return '张';
  if (/书/.test(keyword)) return '本';
  return '笔';
}

function scopeLabel(monthKey, selectedMonth) {
  if (monthKey === selectedMonth) return '这个月';
  if (monthKey === addMonths(selectedMonth, -1)) return '上个月';
  if (monthKey === addMonths(selectedMonth, 1)) return '下个月';
  return monthLabel(monthKey);
}

function monthlyCompareText(current, previous) {
  if (!previous) return current ? '上月开始有记录' : '';
  if (!current) return '这个月没有记录';
  const delta = current - previous;
  if (Math.abs(delta) < 0.005) return '和上月持平';
  return `比上月${delta > 0 ? '多' : '少'} ${formatPercent(Math.abs((delta / previous) * 100), 0)}`;
}

function emptyAnswer(title, meta = '这个月还没有相关记录。') {
  return {
    ok: true,
    title,
    display: '¥0.00',
    meta,
  };
}

function makeAnswer(question, monthKey, title, display, meta, extra = {}) {
  return {
    ok: true,
    question,
    monthKey,
    monthLabel: monthLabel(monthKey),
    title,
    display,
    meta,
    ...extra,
  };
}

/**
 * 本地自然语言问账。没有接大模型，但把账单里常见的问法做成稳定的规则，
 * 回答会落到真实交易和预算上，不会编数字。
 */
export function answerQuestion(questionInput, { transactions, monthKey: selectedMonth, budget, today = new Date() }) {
  const question = String(questionInput || '').replace(/\s+/g, '').trim();
  if (!question) return null;

  const monthKey = resolveMonth(question, selectedMonth, today);
  const monthTxs = transactionsForMonth(transactions, monthKey);
  const previousMonth = addMonths(monthKey, -1);
  const previousTxs = transactionsForMonth(transactions, previousMonth);
  const overview = buildMonthOverview(transactions, monthKey, budget, today);
  const category = findCategory(question);
  const keyword = findKeyword(question, transactions);
  const hasEntity = Boolean(category || keyword);
  const entityName = keyword || category;
  const scopeText = scopeLabel(monthKey, selectedMonth);

  if (SUBSCRIPTION_WORDS.test(question) && !keyword) {
    const subscriptions = overview.subscriptions;
    const total = roundMoney(sum(subscriptions.map((subscription) => subscription.amount)));
    if (!subscriptions.length) {
      return emptyAnswer(`${scopeText}的订阅`, '没有检测到跨月重复扣款的订阅。');
    }
    return makeAnswer(
      question,
      monthKey,
      `${scopeText}的订阅`,
      formatMoney(total),
      `${subscriptions.length} 项 · 一年约 ${formatMoney(total * 12)}`,
      { items: subscriptions.map((subscription) => subscription.name) }
    );
  }

  if (BUDGET_WORDS.test(question) && hasEntity) {
    return makeAnswer(
      question,
      monthKey,
      `${entityName}的预算`,
      '未设置',
      '目前只有月度总预算；分类预算可以在预算页之后继续细化。'
    );
  }

  if (BUDGET_WORDS.test(question) && !hasEntity) {
    if (overview.isFuture) {
      return makeAnswer(
        question,
        monthKey,
        `${scopeText}预算`,
        formatMoney(budget),
        `${monthLabel(monthKey)}还没开始，预算为 ${formatMoney(budget)}。`
      );
    }
    if (overview.remaining >= 0) {
      const meta =
        overview.daysRemaining > 0
          ? `每天可花约 ${formatMoney(overview.dailyAllowance || 0)} · 已用 ${formatPercent(overview.progress, 1)}`
          : `已用 ${formatPercent(overview.progress, 1)} · 本月已结束`;
      return makeAnswer(question, monthKey, `${scopeText}预算还剩`, formatMoney(overview.remaining), meta);
    }
    return makeAnswer(
      question,
      monthKey,
      `${scopeText}预算已超`,
      formatMoney(Math.abs(overview.remaining)),
      `已用 ${formatPercent(overview.progress, 1)} · 超出预算`
    );
  }

  if (TOP_WORDS.test(question) && !hasEntity) {
    if (!overview.total) return emptyAnswer('支出分类', '这个月还没有支出，先记一笔或导入账单。');
    const top = overview.topCategory;
    const count = monthTxs.filter((transaction) => transaction.category === top.name).length;
    return makeAnswer(
      question,
      monthKey,
      `${top.name}花得最多`,
      formatMoney(top.value),
      `占本月支出 ${formatPercent(top.pct, 1)} · ${count} 笔`,
      { items: overview.ranked.filter((item) => item.value > 0).slice(0, 3).map((item) => `${item.name} ${formatMoney(item.value, 0)}`) }
    );
  }

  if (COMPARISON_WORDS.test(question) && !hasEntity) {
    const current = monthlyTotal(transactions, monthKey);
    const previous = monthlyTotal(transactions, previousMonth);
    if (!previous) {
      return makeAnswer(
        question,
        monthKey,
        `${scopeText}与上月相比`,
        formatMoney(current),
        '上月还没有记录，暂时没法比较。'
      );
    }
    const delta = roundMoney(current - previous);
    return makeAnswer(
      question,
      monthKey,
      `${scopeText}比上月`,
      delta === 0 ? '持平' : `${delta > 0 ? '多' : '少'} ${formatMoney(Math.abs(delta))}`,
      `本月 ${formatMoney(current)} · 上月 ${formatMoney(previous)}`
    );
  }

  const entityTxs = hasEntity ? filterEntity(monthTxs, { category, keyword }) : monthTxs;
  const previousEntityTxs = hasEntity
    ? filterEntity(previousTxs, { category, keyword })
    : previousTxs;
  const total = roundMoney(sum(entityTxs.map((transaction) => transaction.amount)));
  const previousTotal = roundMoney(sum(previousEntityTxs.map((transaction) => transaction.amount)));
  const label = entityName || '总支出';
  const unit = keyword ? unitFor(keyword) : '笔';

  if (COUNT_WORDS.test(question) && hasEntity) {
    return makeAnswer(
      question,
      monthKey,
      label,
      `${entityTxs.length} ${unit}`,
      entityTxs.length ? `合计 ${formatMoney(total)}` : '这个月没有相关记录。'
    );
  }

  if (COMPARISON_WORDS.test(question) && hasEntity) {
    const delta = roundMoney(total - previousTotal);
    const compare =
      !previousTotal && total
        ? '上月没有记录'
        : delta === 0
          ? '和上月持平'
          : `${delta > 0 ? '多' : '少'} ${formatMoney(Math.abs(delta))}`;
    return makeAnswer(
      question,
      monthKey,
      `${label}，与上月相比`,
      compare,
      `本月 ${formatMoney(total)} · 上月 ${formatMoney(previousTotal)}`
    );
  }

  if (!hasEntity && !TOTAL_WORDS.test(question)) {
    return {
      ok: false,
      question,
      title: '没太听懂这句',
      display: '换一种问法',
      meta: '可以问：这个月奶茶花了多少？ / 这个月还剩多少？ / 哪类花得最多？',
    };
  }

  if (!entityTxs.length) {
    return {
      ...emptyAnswer(label),
      question,
      monthKey,
    };
  }

  if (hasEntity) {
    const share = overview.total > 0 ? (total / overview.total) * 100 : 0;
    const compare = monthlyCompareText(total, previousTotal);
    const bits = [`${entityTxs.length} ${unit}`];
    if (category && !keyword) bits.push(`占 ${formatPercent(share, 1)}`);
    if (compare) bits.push(compare);
    return makeAnswer(question, monthKey, label, formatMoney(total), bits.join(' · '));
  }

  return makeAnswer(
    question,
    monthKey,
    `${scopeText}支出`,
    formatMoney(overview.total),
    `共 ${overview.count} 笔${overview.previousTotal ? ` · ${monthlyCompareText(overview.total, overview.previousTotal)}` : ''}`
  );
}
