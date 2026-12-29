import {
  addMonths,
  clampDay,
  dateKeyFromParts,
  daysInMonth,
  toMonthKey,
} from './date.js';
import { roundMoney, sum } from './utils.js';

export const DEFAULT_BUDGET = 4000;

const food = [
  { day: 1, merchant: '早餐店', note: '豆浆油条', amount: 12, category: '餐饮' },
  { day: 2, merchant: '喜茶', note: '奶茶·多肉葡萄', amount: 32, category: '餐饮' },
  { day: 2, merchant: '咖啡店', note: '美式', amount: 20, category: '餐饮' },
  { day: 3, merchant: '食堂', note: '午餐', amount: 28, category: '餐饮' },
  { day: 4, merchant: '小面馆', note: '晚餐', amount: 36, category: '餐饮' },
  { day: 5, merchant: '奈雪', note: '奶茶·霸气橙子', amount: 28, category: '餐饮' },
  { day: 6, merchant: '超市', note: '生鲜', amount: 128.5, category: '餐饮' },
  { day: 7, merchant: '烧烤摊', note: '夜宵', amount: 96, category: '餐饮' },
  { day: 8, merchant: '蜜雪冰城', note: '奶茶·珍珠', amount: 30, category: '餐饮' },
  { day: 9, merchant: '简餐', note: '午餐', amount: 32, category: '餐饮' },
  { day: 10, merchant: '瑞幸', note: '生椰拿铁', amount: 18, category: '餐饮' },
  { day: 11, merchant: '一点点', note: '奶茶·波霸', amount: 31, category: '餐饮' },
  { day: 12, merchant: '火锅店', note: '晚餐', amount: 168, category: '餐饮' },
  { day: 13, merchant: '面包店', note: '早餐', amount: 14, category: '餐饮' },
  { day: 14, merchant: '喜茶', note: '奶茶·烤黑糖', amount: 33, category: '餐饮' },
  { day: 15, merchant: '外卖', note: '午餐', amount: 26, category: '餐饮' },
  { day: 16, merchant: '星巴克', note: '拿铁', amount: 38, category: '餐饮' },
  { day: 17, merchant: '寿司店', note: '晚餐', amount: 68, category: '餐饮' },
  { day: 18, merchant: '茶百道', note: '奶茶·杨枝甘露', amount: 29, category: '餐饮' },
  { day: 19, merchant: '面馆', note: '午餐', amount: 29, category: '餐饮' },
  { day: 20, merchant: '外卖', note: '晚餐', amount: 31, category: '餐饮' },
  { day: 21, merchant: '古茗', note: '奶茶·芋泥', amount: 35, category: '餐饮' },
  { day: 22, merchant: '烤肉店', note: '聚餐', amount: 128, category: '餐饮' },
  { day: 23, merchant: '早餐店', note: '早餐', amount: 13, category: '餐饮' },
  { day: 24, merchant: '外卖', note: '晚餐', amount: 35, category: '餐饮' },
  { day: 24, merchant: '奈雪', note: '奶茶·鸭屎香', amount: 34, category: '餐饮' },
  { day: 25, merchant: '家常菜', note: '晚餐', amount: 52, category: '餐饮' },
  { day: 26, merchant: '水果店', note: '水果', amount: 68, category: '餐饮' },
  { day: 27, merchant: '烧烤摊', note: '夜宵', amount: 128, category: '餐饮' },
  { day: 28, merchant: '喜茶', note: '奶茶·芝芝莓莓', amount: 34, category: '餐饮' },
  { day: 29, merchant: '简餐', note: '午餐', amount: 32, category: '餐饮' },
];

const transport = [
  { day: 1, merchant: '地铁', note: '地铁充值', amount: 100, category: '交通' },
  { day: 3, merchant: '共享单车', note: '单车', amount: 1.5, category: '交通' },
  { day: 6, merchant: '打车', note: '打车', amount: 36.5, category: '交通' },
  { day: 9, merchant: '共享单车', note: '单车', amount: 1.5, category: '交通' },
  { day: 12, merchant: '铁路', note: '高铁', amount: 180, category: '交通' },
  { day: 15, merchant: '地铁', note: '地铁充值', amount: 100, category: '交通' },
  { day: 18, merchant: '打车', note: '打车', amount: 42, category: '交通' },
  { day: 22, merchant: '共享单车', note: '单车', amount: 1.5, category: '交通' },
  { day: 25, merchant: '打车', note: '打车', amount: 28.7, category: '交通' },
  { day: 27, merchant: '共享单车', note: '单车', amount: 1.5, category: '交通' },
];

const study = [
  { day: 4, merchant: '微信读书', note: '书《置身事内》', amount: 68, category: '学习' },
  { day: 8, merchant: '课程平台', note: '课程', amount: 199, category: '学习' },
  { day: 13, merchant: '打印店', note: '打印资料', amount: 21, category: '学习' },
  { day: 17, merchant: '文具店', note: '文具', amount: 30, category: '学习' },
  { day: 21, merchant: '考试报名', note: '考试报名', amount: 70, category: '学习' },
];

const fun = [
  { day: 3, merchant: '视频会员', note: '会员', amount: 35, category: '娱乐', recurring: true },
  { day: 8, merchant: '音乐会员', note: '会员', amount: 15, category: '娱乐', recurring: true },
  { day: 10, merchant: '电影院', note: '电影票', amount: 96, category: '娱乐' },
  { day: 14, merchant: '游戏平台', note: '游戏充值', amount: 228, category: '娱乐' },
  { day: 16, merchant: '桌游店', note: '桌游', amount: 98, category: '娱乐' },
  { day: 20, merchant: '展览', note: '展览门票', amount: 60, category: '娱乐' },
  { day: 23, merchant: '剧本杀', note: '剧本杀', amount: 40, category: '娱乐' },
];

const social = [
  { day: 5, merchant: '礼物店', note: '朋友生日礼物', amount: 88, category: '人情' },
  { day: 11, merchant: '咖啡店', note: '请客咖啡', amount: 56, category: '人情' },
  { day: 27, merchant: '份子钱', note: '朋友婚礼', amount: 520, category: '人情' },
];

const other = [
  { day: 2, merchant: '云存储', note: '云存储', amount: 18, category: '其他', recurring: true },
  { day: 6, merchant: '快递', note: '快递', amount: 15, category: '其他' },
  { day: 9, merchant: '手机充值', note: '手机充值', amount: 100, category: '其他' },
  { day: 15, merchant: '日用品', note: '日用品', amount: 49.5, category: '其他' },
  { day: 19, merchant: '理发', note: '理发', amount: 60, category: '其他' },
];

const TEMPLATES = [
  ...food,
  ...transport,
  ...study,
  ...fun,
  ...social,
  ...other,
];

const PREVIOUS_TARGETS = {
  food: 1600,
  transport: 520,
  study: 420,
  fun: 600,
  social: 664,
  other: 346,
};

const PREVIOUS_TWO_TARGETS = {
  food: 1500,
  transport: 470,
  study: 360,
  fun: 560,
  social: 660,
  other: 350,
};

const MILK_TEA_TARGETS = {
  1: 217,
  2: 200,
};

function isMilkTea(entry) {
  return entry.note.includes('奶茶');
}

function scaleEntries(entries, target) {
  if (!entries.length) return [];
  const current = sum(entries.map((entry) => entry.amount));
  if (!current) return entries.map((entry) => ({ ...entry, amount: 0 }));
  const factor = target / current;
  const scaled = entries.map((entry) => ({
    ...entry,
    amount: roundMoney(entry.amount * factor),
  }));
  const diff = roundMoney(target - sum(scaled.map((entry) => entry.amount)));
  scaled[scaled.length - 1].amount = roundMoney(scaled[scaled.length - 1].amount + diff);
  return scaled;
}

function buildPreviousEntries(delta, targets) {
  const entries = [];
  const chosenTargets = delta === 1 ? targets : PREVIOUS_TWO_TARGETS;

  // 餐饮: 奶茶单独收敛，方便“这个月奶茶花了多少”的环比回答。
  const foodEntries = TEMPLATES.filter((entry) => entry.category === '餐饮');
  const milkTeaEntries = foodEntries.filter(isMilkTea);
  const nonMilkTeaEntries = foodEntries.filter((entry) => !isMilkTea(entry));
  const milkTeaTarget = MILK_TEA_TARGETS[delta];
  entries.push(...scaleEntries(milkTeaEntries, milkTeaTarget));
  entries.push(...scaleEntries(nonMilkTeaEntries, chosenTargets.food - milkTeaTarget));

  for (const category of ['交通', '学习', '娱乐', '人情', '其他']) {
    const key = {
      交通: 'transport',
      学习: 'study',
      娱乐: 'fun',
      人情: 'social',
      其他: 'other',
    }[category];
    const categoryEntries = TEMPLATES.filter((entry) => entry.category === category);
    const recurring = categoryEntries.filter((entry) => entry.recurring);
    const variable = categoryEntries.filter((entry) => !entry.recurring);
    const fixedTotal = sum(recurring.map((entry) => entry.amount));
    entries.push(...recurring);
    entries.push(...scaleEntries(variable, chosenTargets[key] - fixedTotal));
  }

  return entries;
}

function materialize(entries, monthKey, today, { clampToToday = false } = {}) {
  const totalDays = daysInMonth(monthKey);
  const maxDay = clampToToday ? Math.max(1, Math.min(today.getDate(), totalDays)) : totalDays;
  return entries.map((entry, index) => ({
    id: `demo-${monthKey}-${index + 1}`,
    date: dateKeyFromParts(
      Number(monthKey.slice(0, 4)),
      Number(monthKey.slice(5, 7)),
      clampDay(monthKey, Math.min(entry.day, maxDay))
    ),
    merchant: entry.merchant,
    note: entry.note,
    amount: roundMoney(entry.amount),
    category: entry.category,
    source: 'demo',
    recurring: Boolean(entry.recurring),
    createdAt: new Date().toISOString(),
  }));
}

/**
 * 首次打开时生成一份可回答问题的演示账本：
 * 当前月 + 前两个月，当前月分类合计与设计稿一致（¥3,846.20）。
 */
export function createSeedData(today = new Date()) {
  const currentMonth = toMonthKey(today);
  const monthOneAgo = addMonths(currentMonth, -1);
  const monthTwoAgo = addMonths(currentMonth, -2);

  const transactions = [
    ...materialize(TEMPLATES, currentMonth, today, { clampToToday: true }),
    ...materialize(buildPreviousEntries(1, PREVIOUS_TARGETS), monthOneAgo, today),
    ...materialize(buildPreviousEntries(2, PREVIOUS_TARGETS), monthTwoAgo, today),
  ];

  return {
    version: 1,
    seeded: true,
    transactions,
    budgets: {
      [monthOneAgo]: DEFAULT_BUDGET,
      [currentMonth]: DEFAULT_BUDGET,
      [monthTwoAgo]: DEFAULT_BUDGET,
    },
  };
}

export const DEMO_TEMPLATE_TOTAL = sum(TEMPLATES.map((entry) => entry.amount));
