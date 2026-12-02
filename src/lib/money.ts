export const MAX_AMOUNT_CENTS = 99_999_999; // ¥999,999.99

/**
 * Parse a decimal string (e.g. "28.5", "100", "0.05") into integer cents.
 * Returns null if invalid, <= 0, more than 2 decimal places, or exceeds MAX_AMOUNT_CENTS.
 */
export function parseDecimalToCents(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d+(?:\.\d{0,2})?$/.test(trimmed)) return null;

  const [wholePart, fracPart = ''] = trimmed.split('.');
  const whole = Number.parseInt(wholePart, 10);
  const frac = Number.parseInt(fracPart.padEnd(2, '0'), 10);
  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(frac)) return null;

  const cents = whole * 100 + frac;
  if (cents <= 0 || cents > MAX_AMOUNT_CENTS) return null;
  return cents;
}

/**
 * Format integer cents into human-readable decimal currency string without symbol.
 */
export function formatCents(
  cents: number,
  opts?: { showSign?: boolean; masked?: boolean; compact?: boolean }
): string {
  if (opts?.masked) return '****';

  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  const sign = safeCents < 0 ? '-' : opts?.showSign && safeCents > 0 ? '+' : '';
  const absCents = Math.abs(safeCents);

  if (opts?.compact && absCents >= 100_000_00) {
    const wan = absCents / 100_000_00;
    return `${sign}${wan.toFixed(wan >= 10 ? 1 : 2).replace(/\.0+$/, '')}w`;
  }

  const yuan = Math.floor(absCents / 100);
  const remainder = absCents % 100;
  const yuanFormatted = yuan.toLocaleString('en-US');
  const centFormatted = String(remainder).padStart(2, '0');
  return `${sign}${yuanFormatted}.${centFormatted}`;
}

export function centsToInputString(cents: number): string {
  if (cents <= 0) return '';
  const whole = Math.floor(cents / 100);
  const frac = cents % 100;
  if (frac === 0) return String(whole);
  if (frac % 10 === 0) return `${whole}.${Math.floor(frac / 10)}`;
  return `${whole}.${String(frac).padStart(2, '0')}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Format a Date instance using local timezone (never UTC toISOString).
 */
export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getLocalTodayStr(now: Date = new Date()): string {
  return formatLocalDate(now);
}

export function getLocalYearMonthStr(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

export function shiftLocalDays(dateStr: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return getLocalTodayStr();
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day + deltaDays);
  return formatLocalDate(d);
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!match) return getLocalYearMonthStr();
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const d = new Date(year, month + deltaMonths, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

export function formatChineseDateLabel(dateStr: string, todayStr: string = getLocalTodayStr()): string {
  if (dateStr === todayStr) return '今天';
  if (dateStr === shiftLocalDays(todayStr, -1)) return '昨天';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day);
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${month}月${day}日 ${weekdays[d.getDay()]}`;
}

export function formatYearMonthChinese(yearMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!match) return yearMonth;
  return `${match[1]}年${Number(match[2])}月`;
}
