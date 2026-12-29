export const pad2 = (value) => String(value).padStart(2, '0');

export function toMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function toDateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey) {
  const [year, month, day] = String(dateKey || '').split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function monthOf(dateKey) {
  return String(dateKey || '').slice(0, 7);
}

export function monthLabel(monthKey) {
  const [year, month] = String(monthKey || '').split('-').map(Number);
  if (!year || !month) return '';
  return `${year}年${month}月`;
}

export function monthNumberLabel(monthKey) {
  const [, month] = String(monthKey || '').split('-').map(Number);
  return month ? `${month}月` : '';
}

export function addMonths(monthKey, delta) {
  const [year, month] = String(monthKey || '').split('-').map(Number);
  const date = new Date(year, (month || 1) - 1 + delta, 1);
  return toMonthKey(date);
}

export function addMonthsToDate(dateKey, delta) {
  const date = parseDateKey(dateKey);
  // Pin to the last day of the target month to avoid 1/31 -> 3/3 style jumps.
  const targetFirst = new Date(date.getFullYear(), date.getMonth() + delta, 1);
  const lastDay = new Date(targetFirst.getFullYear(), targetFirst.getMonth() + 1, 0).getDate();
  const day = Math.min(date.getDate(), lastDay);
  return toDateKey(new Date(targetFirst.getFullYear(), targetFirst.getMonth(), day));
}

export function daysInMonth(monthKey) {
  const [year, month] = String(monthKey || '').split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

export function compareMonthKeys(a, b) {
  return String(a).localeCompare(String(b));
}

export function isCurrentMonth(monthKey, today = new Date()) {
  return monthKey === toMonthKey(today);
}

export function isFutureMonth(monthKey, today = new Date()) {
  return compareMonthKeys(monthKey, toMonthKey(today)) > 0;
}

export function elapsedDaysInMonth(monthKey, today = new Date()) {
  const current = toMonthKey(today);
  if (monthKey < current) return daysInMonth(monthKey);
  if (monthKey > current) return 0;
  return Math.min(today.getDate(), daysInMonth(monthKey));
}

export function remainingDaysInMonth(monthKey, today = new Date()) {
  const current = toMonthKey(today);
  if (monthKey < current) return 0;
  if (monthKey > current) return daysInMonth(monthKey);
  return Math.max(daysInMonth(monthKey) - today.getDate() + 1, 0);
}

export function dateLabel(dateKey) {
  const [, month, day] = String(dateKey || '').split('-').map(Number);
  if (!month || !day) return String(dateKey || '');
  return `${month}月${day}日`;
}

export function dateLabelWithYear(dateKey) {
  const [year, month, day] = String(dateKey || '').split('-').map(Number);
  if (!year) return '';
  return `${year}年${month}月${day}日`;
}

export function dateKeyFromParts(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function clampDay(monthKey, day) {
  return Math.min(Math.max(1, day), daysInMonth(monthKey));
}

export function dateOffsetDays(dateKey, delta) {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + delta);
  return toDateKey(date);
}

export function formatTimestamp(date = new Date()) {
  return date.toISOString();
}
