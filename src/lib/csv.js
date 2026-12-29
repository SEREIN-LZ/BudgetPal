import { inferCategory, normalizeCategory } from './categories.js';
import { toDateKey } from './date.js';
import { normalizeText, roundMoney, uid } from './utils.js';

const HEADER_ALIASES = {
  date: ['交易时间', '交易日期', '日期', '时间', '付款时间', '支付时间', '创建时间', '交易创建时间', '订单时间'],
  amount: ['金额(元)', '金额（元）', '金额', '交易金额', '付款金额', '实付金额', '实付款', '总金额', '订单金额', '支付金额'],
  merchant: ['交易对方', '商户名称', '商户', '收款方', '对方', '商家', '店铺', '卖家', '卖家名称', '交易对象'],
  description: ['商品名称', '商品', '备注', '商品说明', '交易说明', '摘要', '订单详情', '商品详情'],
  type: ['收/支', '收支', '资金方向', '交易方向', '收支类型'],
  status: ['交易状态', '当前状态', '状态'],
  category: ['分类', '类别'],
  orderId: ['交易订单号', '交易号', '订单号', '交易流水号', '交易单号', '商户单号'],
};

function normalizeHeader(value = '') {
  return String(value)
    .replace(/\s+/g, '')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/\(元\)/g, '')
    .replace(/：/g, ':')
    .toLowerCase();
}

const aliasLookup = Object.fromEntries(
  Object.entries(HEADER_ALIASES).flatMap(([field, aliases]) =>
    aliases.map((alias) => [normalizeHeader(alias), field])
  )
);

export function decodeCsvBuffer(buffer) {
  const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : buffer;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, '');
  } catch {
    try {
      return new TextDecoder('gb18030').decode(bytes).replace(/^\uFEFF/, '');
    } catch {
      return new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '');
    }
  }
}

export async function decodeCsvFile(file) {
  const buffer = await file.arrayBuffer();
  return decodeCsvBuffer(buffer);
}

function detectDelimiter(text) {
  const sample = String(text)
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .slice(0, 12)
    .join('\n');
  const candidates = [',', '\t', ';'];
  let best = ',';
  let bestCount = -1;
  for (const delimiter of candidates) {
    const count = sample.split(delimiter).length - 1;
    if (count > bestCount) {
      best = delimiter;
      bestCount = count;
    }
  }
  return best;
}

export function parseCsv(text) {
  const delimiter = detectDelimiter(text);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const source = String(text || '');

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      field = '';
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  }

  return rows;
}

export function findHeader(rows) {
  let best = null;
  const limit = Math.min(rows.length, 40);

  for (let rowIndex = 0; rowIndex < limit; rowIndex += 1) {
    const row = rows[rowIndex];
    const mapping = {};
    const used = new Set();
    row.forEach((cell, columnIndex) => {
      const field = aliasLookup[normalizeHeader(cell)];
      if (field && !used.has(field)) {
        mapping[field] = columnIndex;
        used.add(field);
      }
    });

    const score =
      (mapping.date !== undefined ? 1 : 0) +
      (mapping.amount !== undefined ? 1 : 0) +
      (mapping.merchant !== undefined ? 1 : 0) +
      (mapping.description !== undefined ? 1 : 0) +
      (mapping.type !== undefined ? 1 : 0) +
      (mapping.orderId !== undefined ? 1 : 0);

    if (
      mapping.date !== undefined &&
      mapping.amount !== undefined &&
      score >= 2 &&
      (!best || score > best.score)
    ) {
      best = { rowIndex, mapping, score };
    }
  }

  return best;
}

export function parseAmount(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  let text = String(value || '')
    .trim()
    .replace(/[￥¥\s]/g, '')
    .replace(/[，,]/g, '')
    .replace(/[（）()]/g, '')
    .replace(/元/g, '');
  if (!text) return NaN;
  text = text.replace(/[−–—]/g, '-');
  if (!/^-?\d+(?:\.\d+)?$/.test(text)) {
    const match = text.match(/-?\d+(?:\.\d+)?/);
    if (!match) return NaN;
    text = match[0];
  }
  return Number(text);
}

export function parseDateValue(value) {
  const text = String(value || '')
    .trim()
    .replace(/[０-９]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
    .replace(/[／]/g, '/')
    .replace(/[．]/g, '.')
    .replace(/[－]/g, '-');

  if (!text) return '';

  let match = text.match(/(\d{4})\s*[年/\-.]\s*(\d{1,2})\s*[月/\-.]\s*(\d{1,2})/);
  if (!match) match = text.match(/(\d{4})(\d{2})(\d{2})/);
  if (!match) {
    const monthFirst = text.match(/(\d{1,2})\s*[月/\-.]\s*(\d{1,2})\s*[日/\-.]\s*(\d{4})/);
    if (monthFirst) match = [monthFirst[0], monthFirst[3], monthFirst[1], monthFirst[2]];
  }
  if (!match) {
    const partial = text.match(/(\d{1,2})\s*[月/\-.]\s*(\d{1,2})\s*日?/);
    if (partial) {
      const year = new Date().getFullYear();
      match = [partial[0], year, partial[1], partial[2]];
    }
  }
  if (!match) {
    const parsed = new Date(text);
    if (!Number.isNaN(parsed.getTime())) return toDateKey(parsed);
    return '';
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return '';
  }
  return toDateKey(date);
}

function normalizeKey(value) {
  return normalizeText(value).replace(/[·•,，。.\-_/\\()（）\s]/g, '').toLowerCase();
}

function dedupeKey(transaction) {
  if (transaction.externalId) return `order:${transaction.externalId}`;
  return [
    transaction.date,
    roundMoney(transaction.amount).toFixed(2),
    normalizeKey(transaction.merchant),
    normalizeKey(transaction.note),
  ].join('|');
}

function isIncomeType(type) {
  const text = String(type || '').trim();
  if (!text) return false;
  return ['收入', '转入', '入账', '收款'].some((word) => text.includes(word));
}

function shouldSkipStatus(status) {
  const text = String(status || '').trim();
  if (!text) return false;
  return ['不计收支', '退款', '关闭', '失败', '取消', '撤销', '未付款'].some((word) =>
    text.includes(word)
  );
}

function skipReason(type, status) {
  if (shouldSkipStatus(status)) return '非有效交易';
  if (isIncomeType(type)) return '非支出';
  return '';
}

export function analyzeCsvText(text, existingTransactions = [], fileName = '') {
  const rows = parseCsv(text);
  if (!rows.length) {
    return { ok: false, error: '文件里没有可读取的内容。' };
  }
  const header = findHeader(rows);
  if (!header) {
    return {
      ok: false,
      error: '没有找到「日期」和「金额」列。请确认 CSV 带有表头，或使用页面里的示例 CSV。',
    };
  }

  const { rowIndex, mapping } = header;
  const existingKeys = new Set(
    existingTransactions
      .filter((transaction) => transaction && transaction.date && transaction.amount)
      .map((transaction) => dedupeKey(transaction))
  );
  const seenKeys = new Set();
  const batchId = uid('batch');
  const transactions = [];
  const report = {
    totalRows: 0,
    imported: 0,
    duplicates: 0,
    nonExpense: 0,
    otherSkipped: 0,
    invalid: 0,
    categories: {},
    fileName,
  };
  const dateRange = { min: '', max: '' };

  for (let index = rowIndex + 1; index < rows.length; index += 1) {
    const row = rows[index];
    if (!row || !row.some((cell) => String(cell || '').trim())) continue;
    report.totalRows += 1;

    const type = mapping.type !== undefined ? row[mapping.type] : '';
    const status = mapping.status !== undefined ? row[mapping.status] : '';
    const skip = skipReason(type, status);
    if (skip === '非支出') {
      report.nonExpense += 1;
      continue;
    }
    if (skip) {
      report.otherSkipped += 1;
      continue;
    }

    const date = mapping.date !== undefined ? parseDateValue(row[mapping.date]) : '';
    const rawAmount = mapping.amount !== undefined ? parseAmount(row[mapping.amount]) : NaN;
    if (!date || !Number.isFinite(rawAmount) || rawAmount === 0) {
      report.invalid += 1;
      continue;
    }

    const amount = roundMoney(Math.abs(rawAmount));
    const merchantRaw =
      mapping.merchant !== undefined ? String(row[mapping.merchant] || '').trim() : '';
    const noteRaw =
      mapping.description !== undefined ? String(row[mapping.description] || '').trim() : '';
    const merchant = merchantRaw || noteRaw || '未命名消费';
    const note = merchantRaw ? noteRaw : '';
    const category = normalizeCategory(
      mapping.category !== undefined ? row[mapping.category] : '',
      merchant,
      note
    );
    const externalId =
      mapping.orderId !== undefined ? String(row[mapping.orderId] || '').trim() : '';

    const transaction = {
      id: uid('tx'),
      date,
      merchant,
      note,
      amount,
      category,
      source: 'csv',
      importBatch: batchId,
      externalId: externalId || undefined,
      createdAt: new Date().toISOString(),
    };
    const key = dedupeKey(transaction);
    if (existingKeys.has(key) || seenKeys.has(key)) {
      report.duplicates += 1;
      continue;
    }

    seenKeys.add(key);
    transactions.push(transaction);
    report.imported += 1;
    report.categories[category] = (report.categories[category] || 0) + 1;
    if (!dateRange.min || date < dateRange.min) dateRange.min = date;
    if (!dateRange.max || date > dateRange.max) dateRange.max = date;
  }

  report.dateRange = dateRange;
  report.batchId = batchId;

  if (!transactions.length) {
    return {
      ok: true,
      empty: true,
      fileName,
      report,
      transactions: [],
      header,
      columns: Object.keys(mapping),
    };
  }

  return {
    ok: true,
    empty: false,
    fileName,
    report,
    transactions,
    header,
    columns: Object.keys(mapping),
  };
}

export async function analyzeCsvFile(file, existingTransactions) {
  const text = await decodeCsvFile(file);
  return analyzeCsvText(text, existingTransactions, file.name);
}

export function sampleCsv(monthKey = '') {
  const month = /^\d{4}-\d{2}$/.test(monthKey) ? monthKey : '2026-12';
  const rows = [
    ['日期', '金额', '商户', '备注', '分类', '收/支'],
    [`${month}-02`, '18.00', '茶饮店', '奶茶', '餐饮', '支出'],
    [`${month}-03`, '4.00', '地铁', '地铁', '交通', '支出'],
    [`${month}-04`, '45.00', '书店', '书', '学习', '支出'],
    [`${month}-05`, '99.00', '花店', '朋友生日礼物', '人情', '支出'],
    [`${month}-06`, '18.00', '云存储', '云存储', '其他', '支出'],
  ];
  return rows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
}
