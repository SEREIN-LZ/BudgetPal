export const CATEGORIES = [
  { name: '餐饮', key: 'food' },
  { name: '交通', key: 'transport' },
  { name: '学习', key: 'study' },
  { name: '娱乐', key: 'fun' },
  { name: '人情', key: 'social' },
  { name: '其他', key: 'other' },
];

export const CATEGORY_NAMES = CATEGORIES.map((category) => category.name);

export function categoryKey(name) {
  return CATEGORIES.find((category) => category.name === name)?.key || 'other';
}

export function categoryColor(name) {
  return `var(--cat-${categoryKey(name)})`;
}

const RULES = [
  {
    category: '其他',
    words: ['云存储', 'icloud', '快递', '日用品', '理发', '手机充值', '话费', '洗护', '纸巾', '收纳'],
  },
  {
    category: '人情',
    words: ['份子', '随礼', '红包', '礼物', '生日', '请客', '婚礼', '满月', '乔迁', '聚会', '看望'],
  },
  {
    category: '学习',
    words: ['课程', '培训', '考试', '报名', '学费', '文具', '打印', '图书', '书店', '得到', '知识', '英语', '读书', '教材', '论文'],
  },
  {
    category: '娱乐',
    words: ['电影', '游戏', '会员', '视频', '音乐', 'ktv', '桌游', '剧本杀', '演唱会', '展览', '门票', 'steam', 'switch', '手办', '盲盒'],
  },
  {
    category: '交通',
    words: ['地铁', '公交', '打车', '滴滴', '高德', '出租', '高铁', '火车', '机票', '加油', '停车', '单车', '车票', '高速', '过路费'],
  },
  {
    category: '餐饮',
    words: ['奶茶', '咖啡', '外卖', '餐厅', '食堂', '火锅', '烧烤', '夜宵', '早餐', '午餐', '晚餐', '超市', '生鲜', '水果', '面包', '蛋糕', '零食', '饮料', '喜茶', '奈雪', '蜜雪', '一点点', '茶百道', '古茗', '瑞幸', '星巴克', '麦当劳', '肯德基', '汉堡', '面馆', '简餐', '寿司', '烤肉', '家常菜', '饭', '餐', '茶'],
  },
];

export function inferCategory(merchant = '', note = '') {
  const text = `${merchant} ${note}`.toLowerCase();
  if (!text.trim()) return '其他';
  for (const rule of RULES) {
    if (rule.words.some((word) => text.includes(word))) {
      return rule.category;
    }
  }
  return '其他';
}

export function normalizeCategory(value, merchant = '', note = '') {
  const text = String(value || '').trim();
  if (!text) return inferCategory(merchant, note);
  const exact = CATEGORIES.find((category) => category.name === text);
  if (exact) return exact.name;
  const contained = CATEGORIES.find((category) => text.includes(category.name));
  if (contained) return contained.name;
  return inferCategory(merchant, note);
}

export function categoryTone(name) {
  return `cat-${categoryKey(name)}`;
}
