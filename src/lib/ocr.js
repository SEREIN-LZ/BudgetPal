import { inferCategory } from './categories.js';
import { toDateKey, toMonthKey } from './date.js';
import { roundMoney } from './utils.js';

const GENERIC_TITLES = [
  '订单详情',
  '订单信息',
  '订单',
  '支付成功',
  '付款成功',
  '支付凭证',
  '电子小票',
  '小票',
  '收据',
  '账单详情',
  '交易详情',
  '收货地址',
  '商品详情',
  '确认订单',
];

const TOTAL_LABELS = [
  { word: '实付款', priority: 1 },
  { word: '实付', priority: 1 },
  { word: '付款金额', priority: 2 },
  { word: '支付金额', priority: 2 },
  { word: '订单金额', priority: 3 },
  { word: '合计', priority: 4 },
  { word: '总计', priority: 4 },
  { word: '应付', priority: 5 },
  { word: '总额', priority: 5 },
  { word: '金额', priority: 6 },
];

const TOTAL_PATTERN = /(实付款|实付|付款金额|支付金额|订单金额|合计|总计|应付|总额|金额)[^\d]{0,10}?[¥￥]?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/g;

function normalizeText(text = '') {
  let value = String(text)
    .replace(/[０-９]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
    .replace(/[，]/g, ',')
    .replace(/[：]/g, ':')
    .replace(/[￥]/g, '¥')
    .replace(/\r/g, '\n');

  // Tesseract 经常在汉字之间插入空格（“合 计 50.00”），不压掉会漏掉字段。
  let previous = '';
  while (value !== previous) {
    previous = value;
    value = value.replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1');
  }

  return value.replace(/[ \t]+/g, ' ').trim();
}

function toAmount(value) {
  const number = Number(String(value || '').replace(/,/g, ''));
  return Number.isFinite(number) ? roundMoney(number) : NaN;
}

function findTotal(text) {
  const candidates = [];
  TOTAL_PATTERN.lastIndex = 0;
  let match;
  while ((match = TOTAL_PATTERN.exec(text)) !== null) {
    const label = TOTAL_LABELS.find((item) => item.word === match[1]);
    const amount = toAmount(match[2]);
    if (!label || !Number.isFinite(amount) || amount <= 0 || amount > 999999) continue;
    candidates.push({ amount, priority: label.priority, label: label.word });
  }

  if (candidates.length) {
    const minPriority = Math.min(...candidates.map((item) => item.priority));
    const best = candidates
      .filter((item) => item.priority === minPriority)
      .sort((a, b) => b.amount - a.amount)[0];
    return { amount: best.amount, labeled: true, label: best.label };
  }

  // 没有“合计/实付”这类字段时，只在带货币符号的数字里做兜底，并提示用户核对。
  const currencyMatches = [...text.matchAll(/[¥]\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/g)]
    .map((match) => toAmount(match[1]))
    .filter((amount) => Number.isFinite(amount) && amount > 0 && amount < 999999);
  if (currencyMatches.length) {
    return { amount: Math.max(...currencyMatches), labeled: false, label: '' };
  }
  return { amount: null, labeled: false, label: '' };
}

function cleanMerchantName(value) {
  return String(value || '')
    .replace(/^(商户|商家|收款方|店铺|卖家|收款人|店名)[:：\s]*/g, '')
    .replace(/[¥￥]\s*[0-9.,]+/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/[|｜].*$/, '')
    .trim()
    .slice(0, 28);
}

function findMerchant(text, lines) {
  const labelPatterns = [
    /(?:商户名称|商户|商家名称|商家|收款方|店铺名称|店铺|卖家名称|卖家|收款人|店名)\s*[:：]?\s*([^\n]{1,32})/,
  ];
  for (const pattern of labelPatterns) {
    const match = text.match(pattern);
    if (match) {
      const name = cleanMerchantName(match[1]);
      if (name && name.length >= 2) return name;
    }
  }

  // 电商订单截图里常见“XX官方旗舰店已签收”，商家名会比页面标题更可靠。
  const storefront = text.match(
    /([\u4e00-\u9fa5A-Za-z0-9·&]{2,18}(?:官方旗舰店|旗舰店|专营店|专卖店|自营店|官方店|品牌店|小店|便利店))/
  );
  if (storefront) {
    const name = cleanMerchantName(storefront[1]);
    if (name && name.length >= 2) return name;
  }

  for (const rawLine of lines) {
    const line = rawLine.replace(/^[\s·•\-—]+/, '').trim();
    if (!line || line.length < 2 || line.length > 28) continue;
    if (GENERIC_TITLES.some((title) => line.includes(title))) continue;
    if (/[0-9]{2,}|¥|订单号|单号|时间|日期|合计|金额|支付|付款|退款|收货/.test(line)) continue;
    if (/[\]\[{}<>|]/.test(line)) continue;
    if (!/[\u4e00-\u9fa5]{2,}|[A-Za-z]{3,}/.test(line)) continue;
    const name = cleanMerchantName(line);
    if (name && name.length >= 2) return name;
  }

  return '';
}

function findDate(text, today = new Date()) {
  let match = text.match(/(\d{4})\s*[年/\-.]\s*(\d{1,2})\s*[月/\-.]\s*(\d{1,2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (!Number.isNaN(date.getTime())) return toDateKey(date);
  }
  match = text.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日?/);
  if (match) {
    const date = new Date(today.getFullYear(), Number(match[1]) - 1, Number(match[2]));
    if (!Number.isNaN(date.getTime())) return toDateKey(date);
  }
  match = text.match(/(\d{1,2})\s*[-/.]\s*(\d{1,2})/);
  if (match) {
    const date = new Date(today.getFullYear(), Number(match[1]) - 1, Number(match[2]));
    if (!Number.isNaN(date.getTime())) return toDateKey(date);
  }
  return toDateKey(today);
}

function extractItems(lines) {
  const totalIndex = lines.findIndex((line) =>
    /合计|总计|实付|应付|付款|支付|订单时间|支付方式/.test(line)
  );
  const candidates = totalIndex >= 0 ? lines.slice(0, totalIndex) : lines;
  const ignored = /合计|总计|实付|应付|优惠|订单|时间|日期|电话|地址|会员|积分|数量|配送|运费|服务费|支付/;
  const items = [];
  for (const rawLine of candidates) {
    const line = rawLine.trim();
    if (!line || ignored.test(line)) continue;
    const match = line.match(/^(.{1,24}?)\s+[¥￥]?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)$/);
    if (!match) continue;
    const name = match[1].replace(/[¥￥]/g, '').trim();
    if (name.length < 2 || /^[0-9.\s]+$/.test(name)) continue;
    const hasChinese = /[\u4e00-\u9fa5]/.test(name);
    if (!hasChinese && (name.length < 5 || /[\]\[{}<>|]/.test(name))) continue;
    if (!items.includes(name)) items.push(name);
  }
  return items.slice(0, 4);
}

export function parseOcrText(rawText, today = new Date()) {
  const text = normalizeText(rawText);
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const total = findTotal(text);
  const merchant = findMerchant(text, lines);
  const date = findDate(text, today);
  const items = extractItems(lines);
  const category = inferCategory(merchant, text);

  return {
    amount: total.amount,
    merchant: merchant || '小票消费',
    date,
    category,
    note: items.join('、'),
    rawText: text,
    items,
    totalLabel: total.label,
    lowConfidence: !total.labeled || !merchant,
  };
}

let workerPromise = null;
let activeProgress = null;

function progress(message) {
  activeProgress?.(message);
}

async function getWorker() {
  if (!workerPromise) {
    const base = import.meta.env.BASE_URL || '/';
    const tesseract = await import('tesseract.js');
    workerPromise = tesseract
      .createWorker('chi_sim+eng', 1, {
        workerPath: `${base}ocr/worker.min.js`,
        corePath: `${base}ocr/core`,
        langPath: `${base}ocr/tessdata`,
        cacheMethod: 'write',
        logger: (message) => progress(message),
      })
      .catch((error) => {
        workerPromise = null;
        throw error;
      });
  }
  return workerPromise;
}

async function prepareImage(file) {
  if (!isImageFile(file)) {
    throw new Error('请选择图片文件（截图或小票照片）。');
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = Math.max(bitmap.width, bitmap.height);
    const scale = maxSide > 2000 ? 2000 / maxSide : maxSide < 1000 ? 1.8 : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const image = context.getImageData(0, 0, width, height);
    const data = image.data;
    const contrast = 1.28;
    const intercept = 128 * (1 - contrast);
    for (let index = 0; index < data.length; index += 4) {
      const gray = 0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2];
      const adjusted = Math.max(0, Math.min(255, gray * contrast + intercept));
      data[index] = adjusted;
      data[index + 1] = adjusted;
      data[index + 2] = adjusted;
    }
    context.putImageData(image, 0, 0);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    return blob || file;
  } catch {
    throw new Error('这张图片打不开，换一张更清楚的截图或照片试试。');
  }
}

export async function recognizeReceipt(file, onProgress) {
  activeProgress = onProgress;
  try {
    const worker = await getWorker();
    const image = await prepareImage(file);
    const result = await worker.recognize(image);
    const parsed = parseOcrText(result.data.text || '', new Date());
    parsed.confidence = Number(result.data.confidence || 0);
    parsed.lowConfidence = parsed.lowConfidence || parsed.confidence < 60;
    return parsed;
  } finally {
    activeProgress = null;
  }
}

export function isImageFile(file) {
  return Boolean(
    file &&
      (String(file.type || '').startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(file.name || ''))
  );
}

export function monthKeyFromDate(dateKey) {
  return String(dateKey || '').slice(0, 7) || toMonthKey();
}
