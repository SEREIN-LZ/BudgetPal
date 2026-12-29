import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));

/* ------------------------------------------------------------------ */
/*  Data                                                              */
/* ------------------------------------------------------------------ */

const DATE = '2026年12月';
const BUDGET = 4000;
const SPENT = 3846.2;
const REMAINING = BUDGET - SPENT;
const DAYS_LEFT = 3;
const DAILY_ALLOWANCE = 51;
const MILK_TEA = { amount: 286, cups: 9, change: 32 };

const CATS = [
  { key: 'food', name: '餐饮', value: 1486.5, pct: 38.6 },
  { key: 'transport', name: '交通', value: 493.2, pct: 12.8 },
  { key: 'study', name: '学习', value: 388, pct: 10.1 },
  { key: 'fun', name: '娱乐', value: 572, pct: 14.9 },
  { key: 'social', name: '人情', value: 664, pct: 17.3 },
  { key: 'other', name: '其他', value: 242.5, pct: 6.3 },
];

const RANKED = [...CATS].sort((a, b) => b.value - a.value);

const DAILY = [
  68, 124, 90, 72, 96, 232, 188, 54, 206, 61, 285, 123, 39, 58, 148, 92,
  114, 188, 102, 82, 118, 76, 128, 90, 94, 173, 520, 122, 103.2, 0, 0,
];
const WEEKS = [
  { label: '1–7', value: 870 },
  { label: '8–14', value: 826 },
  { label: '15–21', value: 844 },
  { label: '22–28', value: 1203 },
  { label: '29–31', value: 103.2, partial: true },
];

const ANOMALIES = [
  {
    date: '12.27',
    cat: '人情',
    title: '份子钱',
    amount: 520,
    note: '近 90 天最高单笔',
    icon: 'gift',
  },
  {
    date: '12.18',
    cat: '娱乐',
    title: '游戏充值',
    amount: 228,
    note: '比日常单笔高 3.8 倍',
    icon: 'game',
  },
];

const SUBS = [
  { name: '视频会员', price: 35 },
  { name: '云存储', price: 18 },
  { name: '音乐会员', price: 15 },
];

const money = (n, digits = 2) =>
  '¥' +
  Number(n).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const amountNumber = (n) =>
  Number(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const catStyle = (key) => `var(--cat-${key})`;

/* ------------------------------------------------------------------ */
/*  Icons                                                             */
/* ------------------------------------------------------------------ */

const ICONS = {
  overview:
    '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  list:
    '<path d="M8 6.5h12M8 12h12M8 17.5h12"/><circle cx="4" cy="6.5" r=".9" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r=".9" fill="currentColor" stroke="none"/><circle cx="4" cy="17.5" r=".9" fill="currentColor" stroke="none"/>',
  insight:
    '<path d="M4.2 19V5M4.2 19h15.6"/><path d="m7.8 14.8 3.2-4 3.1 2.4 4.6-5.2"/>',
  budget:
    '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12V3.5Z"/><path d="M15 3.8A8.2 8.2 0 0 1 20.2 9H15V3.8Z"/>',
  scan:
    '<path d="M4 8.5V5a1 1 0 0 1 1-1h3.5M15.5 4H19a1 1 0 0 1 1 1v3.5M20 15.5V19a1 1 0 0 1-1 1h-3.5M8.5 20H5a1 1 0 0 1-1-1v-3.5"/><path d="M7 12h10"/>',
  upload:
    '<path d="M12 15.5V4.5"/><path d="m7.8 8.7 4.2-4.2 4.2 4.2"/><path d="M4 16.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="m7 9.5 5 5 5-5"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m6.5 10.5 5.5-5.5 5.5 5.5"/>',
  arrowRight: '<path d="M4.5 12h15"/><path d="m13.5 6 6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  calendar:
    '<rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3.5v4M16 3.5v4"/>',
  receipt:
    '<path d="M6 3.5h12v17l-2.1-1.3-2 1.3-2-1.3-2 1.3-2-1.3L6 20.5v-17Z"/><path d="M9 8.2h6M9 12h6"/>',
  gift:
    '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M4 13h16"/><path d="M12 9C10 7.2 7.8 5.6 6.8 4.5a2 2 0 0 1 3-2.6C11 3.2 12 6 12 9Zm0 0c2-1.8 4.2-3.4 5.2-4.5a2 2 0 0 0-3-2.6C13 3.2 12 6 12 9Z"/>',
  game:
    '<path d="M7.8 8.2h8.4a4 4 0 0 1 3.9 3.2l1.2 5a2 2 0 0 1-3.5 1.5l-2.4-2.4H8.6l-2.4 2.4a2 2 0 0 1-3.5-1.5l1.2-5a4 4 0 0 1 3.9-3.2Z"/><path d="M8.2 11.2v3M6.7 12.7h3M15.3 11.7h.01M17.2 13.6h.01"/>',
  check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
  spark: '<path d="m12 3 1.6 4.6L18 9l-4.4 1.4L12 15l-1.6-4.6L6 9l4.4-1.4L12 3Z"/><path d="m18.2 15 .8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};

function icon(name, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

function brandMark() {
  return `<svg class="brand-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="12" stroke="currentColor" stroke-width="1.5" opacity=".32"/><path d="M16 4a12 12 0 0 0 0 24 15.5 15.5 0 0 1 0-24Z" fill="currentColor"/></svg>`;
}

function brand() {
  return `<div class="brand">${brandMark()}<span class="brand-name">月余</span></div>`;
}

/* ------------------------------------------------------------------ */
/*  Small shared components                                           */
/* ------------------------------------------------------------------ */

function donut() {
  const r = 64;
  const c = 2 * Math.PI * r;
  const gap = 5;
  let start = 0;
  const segs = CATS.map((cat) => {
    const len = (cat.pct / 100) * c;
    const dash = Math.max(len - gap, 1.5);
    const seg = `<circle class="donut-seg" cx="80" cy="80" r="${r}" fill="none" stroke="${catStyle(cat.key)}" stroke-width="17" stroke-dasharray="${dash.toFixed(2)} ${(c - dash).toFixed(2)}" stroke-dashoffset="${(-start).toFixed(2)}" transform="rotate(-90 80 80)"/>`;
    start += len;
    return seg;
  }).join('');
  return `<div class="donut">
    <svg class="donut-svg" viewBox="0 0 160 160" aria-hidden="true">
      <circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--donut-track)" stroke-width="17"/>
      ${segs}
    </svg>
    <div class="donut-center"><strong>¥3,846</strong><span>本月支出</span></div>
  </div>`;
}

function legendRows(mode = 'pct') {
  return CATS.map(
    (c) => `<div class="legend-row">
      <span class="legend-dot" style="background:${catStyle(c.key)}"></span>
      <span class="legend-name">${c.name}</span>
      <span class="legend-value">${mode === 'amount' ? money(c.value, 0) : c.pct.toFixed(1) + '%'}</span>
    </div>`
  ).join('');
}

function rankRows(compact = false) {
  const max = RANKED[0].value;
  return RANKED.map(
    (c) => `<div class="rank-row">
      <div class="rank-head">
        <span class="rank-name">${c.name}</span>
        <span class="rank-amount">${money(c.value)}</span>
      </div>
      <div class="rank-track"><span class="rank-fill" style="width:${((c.value / max) * 100).toFixed(1)}%;background:${catStyle(c.key)}"></span></div>
    </div>`
  ).join('');
}

function dailyAxis() {
  return `<div class="chart-axis"><span>12.01</span><span>12.08</span><span>12.15</span><span>12.22</span><span>12.29</span></div>`;
}

function weeklyAxis() {
  return `<div class="chart-axis chart-axis-5">${WEEKS.map((w) => `<span>${w.label}</span>`).join('')}</div>`;
}

/* ------------------------------------------------------------------ */
/*  Charts                                                            */
/* ------------------------------------------------------------------ */

function smoothLine(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function dailyArea(id = 'dailyArea', accent = '#D6B46C', peakColor = '#1C1A16') {
  const w = 700;
  const h = 196;
  const top = 40;
  const bottom = 12;
  const max = 560;
  const left = 2;
  const right = 2;
  const innerW = w - left - right;
  const innerH = h - top - bottom;
  const pts = DAILY.map((v, i) => ({
    x: left + (i / (DAILY.length - 1)) * innerW,
    y: top + innerH * (1 - v / max),
  }));
  const line = smoothLine(pts);
  const area = `${line} L${pts[pts.length - 1].x.toFixed(1)} ${(h - bottom).toFixed(1)} L${left} ${(h - bottom).toFixed(1)} Z`;
  const peak = pts[26];
  const grid = [0.25, 0.5, 0.75]
    .map((f) => `<line class="chart-grid" x1="${left}" x2="${w - right}" y1="${(top + innerH * f).toFixed(1)}" y2="${(top + innerH * f).toFixed(1)}"/>`)
    .join('');
  return `<div class="trend-chart">
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${accent}" stop-opacity=".50"/>
          <stop offset="1" stop-color="${accent}" stop-opacity=".04"/>
        </linearGradient>
      </defs>
      ${grid}
      <path d="${area}" fill="url(#${id})"/>
      <path d="${line}" fill="none" stroke="${peakColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      <line class="peak-line" x1="${peak.x.toFixed(1)}" x2="${peak.x.toFixed(1)}" y1="${peak.y.toFixed(1)}" y2="${h - bottom}" vector-effect="non-scaling-stroke"/>
      <circle cx="${peak.x.toFixed(1)}" cy="${peak.y.toFixed(1)}" r="5" fill="${accent}" stroke="${peakColor}" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="peak-label">12.27 <span>¥520</span></div>
  </div>`;
}

function weeklyBars(id = 'weeklyBar', accent = '#E8C672', track = '#2A2722') {
  const w = 700;
  const h = 196;
  const top = 34;
  const bottom = 0;
  const max = 1300;
  const innerH = h - top - bottom;
  const slot = w / WEEKS.length;
  const barW = 78;
  const grid = [0.25, 0.5, 0.75]
    .map((f) => `<line class="chart-grid" x1="0" x2="${w}" y1="${(top + innerH * f).toFixed(1)}" y2="${(top + innerH * f).toFixed(1)}"/>`)
    .join('');
  const bars = WEEKS.map((wk, i) => {
    const bh = Math.max((wk.value / max) * innerH, 3);
    const x = slot * i + (slot - barW) / 2;
    const y = h - bh;
    const isPeak = wk.value === 1203;
    return `<defs>
        <linearGradient id="${id}-${i}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${isPeak ? '#F2D89A' : accent}" stop-opacity="${wk.partial ? '.42' : '1'}"/>
          <stop offset="1" stop-color="${isPeak ? accent : accent}" stop-opacity="${wk.partial ? '.16' : '.55'}"/>
        </linearGradient>
      </defs>
      <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${bh.toFixed(1)}" rx="14" fill="url(#${id}-${i})"/>
      ${isPeak ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="8" rx="4" fill="#F6E4BB"/>` : ''}
    `;
  }).join('');
  return `<div class="trend-chart">
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      ${grid}
      ${bars}
    </svg>
    <div class="peak-label">高峰周 <span>¥1,203</span></div>
  </div>`;
}

function dailyColumns(id = 'dailyColumns', accent = '#C7A35F', peakColor = '#3B2F1D', track = '#DED2BA') {
  const w = 700;
  const h = 196;
  const top = 42;
  const bottom = 2;
  const innerH = h - top - bottom;
  const max = 560;
  const slot = w / DAILY.length;
  const barW = 13;
  const grid = [0.25, 0.5, 0.75]
    .map((f) => `<line class="chart-grid" x1="0" x2="${w}" y1="${(top + innerH * f).toFixed(1)}" y2="${(top + innerH * f).toFixed(1)}"/>`)
    .join('');
  const bars = DAILY.map((v, i) => {
    if (!v) return '';
    const bh = Math.max((v / max) * innerH, 2);
    const x = slot * i + (slot - barW) / 2;
    const y = h - bh;
    const peak = v === 520;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${bh.toFixed(1)}" rx="3" fill="${peak ? peakColor : accent}" opacity="${peak ? 1 : 0.78}"/>`;
  }).join('');
  return `<div class="trend-chart">
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      ${grid}
      <line x1="0" x2="${w}" y1="${h - bottom}" y2="${h - bottom}" stroke="${track}" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
      ${bars}
    </svg>
    <div class="peak-label">12.27 <span>¥520</span></div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/*  Shared markup pieces                                              */
/* ------------------------------------------------------------------ */

const NAV = [
  { label: '概览', icon: 'overview' },
  { label: '明细', icon: 'list' },
  { label: '洞察', icon: 'insight' },
  { label: '预算', icon: 'budget' },
];

function monthChip() {
  return `<button class="month-chip" type="button">${icon('calendar')}<span>${DATE}</span>${icon('chevron', 'icon-chevron')}</button>`;
}

function topActions(extra = '') {
  return `<div class="top-actions">
    ${monthChip()}
    <button class="btn btn-ghost" type="button">${icon('upload')}<span>导入账单</span></button>
    <button class="icon-btn" type="button" aria-label="记一笔">${icon('plus')}</button>
    <button class="btn btn-primary" type="button">${icon('scan')}<span>拍小票</span></button>
    ${extra}
  </div>`;
}

function topbar(theme = '') {
  return `<header class="topbar ${theme}">
    ${brand()}
    <nav class="topnav" aria-label="主导航">
      ${NAV.map((n, i) => `<a href="#" class="${i === 0 ? 'active' : ''}">${n.label}</a>`).join('')}
    </nav>
    ${topActions()}
  </header>`;
}

function sidebar() {
  const subsTotal = SUBS.reduce((a, b) => a + b.price, 0);
  return `<aside class="sidebar">
    ${brand()}
    <nav class="sidenav" aria-label="主导航">
      ${NAV.map((n, i) => `<a href="#" class="side-link ${i === 0 ? 'active' : ''}">${icon(n.icon)}<span>${n.label}</span></a>`).join('')}
    </nav>
    <div class="side-footer">
      <div class="sub-card">
        <div class="sub-head"><span>订阅</span><span class="sub-count">3 项</span></div>
        <div class="sub-amount">${money(subsTotal, 0)}<span>/ 月</span></div>
      </div>
      <button class="side-scan" type="button">
        <span class="scan-badge">${icon('scan')}</span>
        <span>拍小票记账</span>
        ${icon('arrowRight', 'side-scan-arrow')}
      </button>
    </div>
  </aside>`;
}

function hero(theme = '') {
  return `<section class="hero ${theme}">
    <div class="hero-head"><span class="eyebrow">本月支出</span><span class="hero-budget">预算 ${money(BUDGET, 0)}</span></div>
    <div class="hero-amount"><span class="currency">¥</span>3,846<span class="cents">.20</span></div>
    ${theme === 'a' || theme === 'd' ? `<div class="hero-hint"><span>剩余 ${DAYS_LEFT} 天</span><i></i><span>每天可花 ${money(DAILY_ALLOWANCE, 0)}</span></div>` : ''}
    <div class="hero-progress">
      <div class="progress"><span class="progress-fill" style="width:${((SPENT / BUDGET) * 100).toFixed(1)}%"></span></div>
      <div class="progress-meta"><span>已用 96.2%</span><span>还剩 ${money(REMAINING)}</span></div>
    </div>
    <div class="hero-orb" aria-hidden="true"></div>
  </section>`;
}

function categoryPanel(theme = '') {
  return `<section class="panel category ${theme}">
    <div class="panel-head"><h2>分类占比</h2><span class="panel-note">6 类</span></div>
    <div class="category-body">
      ${donut()}
      <div class="legend">${legendRows()}</div>
    </div>
  </section>`;
}

function trendPanel(theme = '', chart = 'daily', title = '每日支出') {
  const body =
    chart === 'weekly'
      ? weeklyBars(`${theme}Weekly`, theme === 'b' ? '#E8C672' : '#D6B46C', '#2A2722')
      : chart === 'columns'
        ? dailyColumns(`${theme}Daily`, theme === 'd' ? '#C7A35F' : '#D6B46C', theme === 'd' ? '#3B2F1D' : '#1C1A16', '#DED2BA')
        : dailyArea(`${theme}Daily`, theme === 'c' ? '#F0DEAA' : '#D6B46C', theme === 'c' ? '#1D1D1F' : '#1C1A16');
  const axis = chart === 'weekly' ? weeklyAxis() : dailyAxis();
  return `<section class="panel trend ${theme}">
    <div class="panel-head">
      <h2>${title}</h2>
      <div class="seg ${theme}"><button class="${chart === 'weekly' ? '' : 'active'}" type="button">日</button><button class="${chart === 'weekly' ? 'active' : ''}" type="button">周</button></div>
    </div>
    ${body}
    ${axis}
  </section>`;
}

function rankingPanel(theme = '', footer = '') {
  return `<section class="panel ranking ${theme}">
    <div class="panel-head"><h2>分类排行</h2>${footer}</div>
    <div class="rank-list">${rankRows()}</div>
  </section>`;
}

function anomalyPanel(theme = '') {
  return `<section class="panel anomaly ${theme}">
    <div class="panel-head"><h2>异常消费</h2><span class="panel-note">2 笔</span></div>
    <div class="anomaly-list">
      ${ANOMALIES.map(
        (a) => `<article class="anomaly-item">
          <div class="anomaly-top"><span class="anomaly-cat">${a.cat} · ${a.title}</span><span class="anomaly-icon">${icon(a.icon)}</span></div>
          <div class="anomaly-amount">${money(a.amount)}</div>
          <div class="anomaly-note"><span>${a.date}</span>${a.note}</div>
        </article>`
      ).join('')}
    </div>
  </section>`;
}

function queryPanel(theme = '') {
  return `<section class="panel query ${theme}">
    <div class="panel-head"><h2>问一句</h2></div>
    <div class="query-box">
      <span>这个月奶茶花了多少？</span>
      <button type="button" aria-label="提问">${icon('arrowUp')}</button>
    </div>
    <div class="answer">
      <div class="answer-row"><span>奶茶</span><strong>${money(MILK_TEA.amount, 0)}</strong></div>
      <div class="answer-note">${MILK_TEA.cups} 杯 <i></i> 比上月多 ${MILK_TEA.change}%</div>
    </div>
    <div class="query-prompts">
      <button type="button">本月还剩多少</button>
      <button type="button">哪类花得最多</button>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/*  Style A — 晨光                                                     */
/* ------------------------------------------------------------------ */

function pageA() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=1440">
  <title>月余 · 晨光</title>
  <link rel="stylesheet" href="css/a.css">
</head>
<body class="theme-a">
  <div class="app">
    ${sidebar()}
    <main class="main">
      <header class="content-top">
        <div class="content-title">概览</div>
        <div class="content-actions">
          ${monthChip()}
          <button class="btn btn-ghost" type="button">${icon('upload')}<span>导入账单</span></button>
          <button class="btn btn-primary" type="button">${icon('plus')}<span>记一笔</span></button>
        </div>
      </header>
      <div class="dash-grid">
        ${hero('a')}
        ${categoryPanel('a')}
        ${trendPanel('a', 'daily', '每日支出')}
        ${rankingPanel('a')}
        ${anomalyPanel('a')}
        ${queryPanel('a')}
      </div>
    </main>
  </div>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/*  Style B — 石墨                                                     */
/* ------------------------------------------------------------------ */

function pageB() {
  const subTotal = SUBS.reduce((a, b) => a + b.price, 0);
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=1440">
  <title>月余 · 石墨</title>
  <link rel="stylesheet" href="css/b.css">
</head>
<body class="theme-b">
  ${topbar('b')}
  <main class="main">
    <div class="row row-1">
      <section class="panel hero b">
        <div class="hero-copy">
          <div class="eyebrow">本月支出</div>
          <div class="hero-amount"><span class="currency">¥</span>3,846<span class="cents">.20</span></div>
          <div class="hero-meta">预算 ${money(BUDGET, 0)} <i></i> 还剩 ${money(REMAINING)}</div>
        </div>
        <div class="budget-ring" aria-hidden="true">
          <svg viewBox="0 0 150 150">
            <circle cx="75" cy="75" r="57" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="11"/>
            <circle cx="75" cy="75" r="57" fill="none" stroke="#E8C672" stroke-width="11" stroke-linecap="round" stroke-dasharray="344.5 358.1" transform="rotate(-90 75 75)"/>
          </svg>
          <div class="ring-label"><strong>96%</strong><span>预算已用</span></div>
        </div>
        <div class="hero-glow" aria-hidden="true"></div>
      </section>
      <div class="mini-grid">
        <section class="panel mini accent">
          <div class="mini-label">今天还能花</div>
          <div class="mini-amount">${money(DAILY_ALLOWANCE, 0)}</div>
          <div class="mini-foot"><span>剩余 ${DAYS_LEFT} 天</span><span class="mini-pill">${icon('check')} 在预算内</span></div>
          <div class="mini-orb" aria-hidden="true"></div>
        </section>
        <section class="panel mini sub-mini">
          <div class="mini-head"><span class="mini-label">订阅</span><span class="mini-count">3 项</span></div>
          <div class="mini-amount">${money(subTotal, 0)}<span>/ 月</span></div>
          <div class="sub-list">
            ${SUBS.map((s) => `<div class="sub-row"><span>${s.name}</span><strong>${money(s.price, 0)}</strong></div>`).join('')}
          </div>
          <div class="sub-foot">自动续费 <span>·</span> 一年 ${money(subTotal * 12, 0)}</div>
        </section>
      </div>
    </div>
    <div class="row row-2">
      ${trendPanel('b', 'weekly', '每周支出')}
      ${categoryPanel('b')}
    </div>
    <div class="row row-3">
      ${rankingPanel('b')}
      ${anomalyPanel('b')}
      ${queryPanel('b')}
    </div>
  </main>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/*  Style C — 留白                                                     */
/* ------------------------------------------------------------------ */

function pageC() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=1440">
  <title>月余 · 留白</title>
  <link rel="stylesheet" href="css/c.css">
</head>
<body class="theme-c">
  ${topbar('c')}
  <main class="main">
    <section class="lead">
      <div class="lead-spend">
        <div class="eyebrow">本月支出</div>
        <div class="hero-amount"><span class="currency">¥</span>3,846<span class="cents">.20</span></div>
        <div class="lead-progress">
          <div class="progress"><span class="progress-fill" style="width:96.2%"></span></div>
          <div class="progress-meta"><span>已用 96.2%</span><span>预算 ${money(BUDGET, 0)}</span></div>
        </div>
      </div>
      <aside class="remaining-card">
        <div class="remaining-label">本月还剩</div>
        <div class="remaining-amount">${money(REMAINING)}</div>
        <div class="remaining-rule"></div>
        <div class="remaining-meta"><span>每天可花</span><strong>${money(DAILY_ALLOWANCE, 0)}</strong></div>
        <div class="remaining-foot">最后 ${DAYS_LEFT} 天</div>
      </aside>
    </section>
    <section class="split analytics">
      ${trendPanel('c', 'daily', '每日支出')}
      ${categoryPanel('c')}
    </section>
    <section class="triptych details">
      ${rankingPanel('c', `<span class="panel-note">订阅 3 项 · ¥68/月</span>`)}
      ${anomalyPanel('c')}
      ${queryPanel('c')}
    </section>
  </main>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/*  Style D — 手帖                                                     */
/* ------------------------------------------------------------------ */

function pageD() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=1440">
  <title>月余 · 手帖</title>
  <link rel="stylesheet" href="css/d.css">
</head>
<body class="theme-d">
  ${topbar('d')}
  <main class="main">
    <div class="row row-1">
      ${hero('d')}
      <section class="panel scan-card">
        <div class="scan-copy">
          <div class="eyebrow">小票 / 订单截图</div>
          <h2>拍一张，自动记</h2>
          <p class="scan-sub">自动识别金额、商户、日期</p>
        </div>
        <div class="receipt">
          <div class="receipt-shop">晚风咖啡</div>
          <div class="receipt-row"><span>拿铁</span><span>32.00</span></div>
          <div class="receipt-row"><span>可颂</span><span>18.00</span></div>
          <div class="receipt-total"><span>合计</span><strong>50.00</strong></div>
        </div>
        <button class="btn btn-primary scan-btn" type="button">${icon('scan')}<span>拍照识别</span></button>
      </section>
    </div>
    <div class="row row-2">
      ${trendPanel('d', 'columns', '每日支出')}
      ${categoryPanel('d')}
    </div>
    <div class="row row-3">
      ${rankingPanel('d', `<span class="panel-note">订阅 3 项 · ¥68/月</span>`)}
      ${anomalyPanel('d')}
      ${queryPanel('d')}
    </div>
  </main>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/*  Write                                                             */
/* ------------------------------------------------------------------ */

fs.writeFileSync(path.join(DIR, 'style-a.html'), pageA(), 'utf8');
fs.writeFileSync(path.join(DIR, 'style-b.html'), pageB(), 'utf8');
fs.writeFileSync(path.join(DIR, 'style-c.html'), pageC(), 'utf8');
fs.writeFileSync(path.join(DIR, 'style-d.html'), pageD(), 'utf8');
console.log('Wrote 4 style pages');
