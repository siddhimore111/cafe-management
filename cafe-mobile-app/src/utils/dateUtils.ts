/**
 * Cross-platform date parsing and formatting utility.
 * Fixes iOS JavaScriptCore / WebKit 'Invalid Date' bugs when parsing:
 * - Microsecond/nanosecond timestamps (e.g. 2026-11-28T16:34:56.397631 or .1876485)
 * - Space-separated SQL datetime strings (e.g. 2026-11-28 16:34:56)
 * - Timestamps without timezone offsets
 */

export const parseSafeDate = (input: any): Date | null => {
  if (!input) return null;
  if (input instanceof Date) {
    return isNaN(input.getTime()) ? null : input;
  }
  if (typeof input === 'number') {
    const d = new Date(input);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof input !== 'string') return null;

  const s = input.trim();
  if (!s) return null;

  // Numeric timestamp in string form (e.g. "1732800000000" or seconds "1732800000")
  if (/^\d{10,13}$/.test(s)) {
    const num = Number(s);
    const d = new Date(num > 9999999999 ? num : num * 1000);
    if (!isNaN(d.getTime())) return d;
  }

  // 1. Truncate microsecond / nanosecond fraction to standard 3 millisecond digits
  // iOS Safari / JSC fails on >3 digits (e.g. .240138 -> .240, .1876485 -> .187)
  let normalized = s.replace(/(\.\d{3})\d+/, '$1');

  // 2. Replace space with 'T' if format is YYYY-MM-DD HH:mm:ss
  if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}/.test(normalized)) {
    normalized = normalized.replace(' ', 'T');
  }

  // 3. Try standard parse first
  let d = new Date(normalized);
  if (!isNaN(d.getTime())) {
    return d;
  }

  // 4. Fallback: manual regex extraction for YYYY-MM-DD and HH:mm:ss
  const match = normalized.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    const hours = match[4] ? parseInt(match[4], 10) : 0;
    const minutes = match[5] ? parseInt(match[5], 10) : 0;
    const seconds = match[6] ? parseInt(match[6], 10) : 0;
    const constructed = new Date(year, month, day, hours, minutes, seconds);
    if (!isNaN(constructed.getTime())) {
      return constructed;
    }
  }

  return null;
};

/**
 * Returns YYYY-MM-DD string in local time zone.
 */
export const getLocalDateKey = (d: Date | string | null | undefined): string => {
  const dateObj = d instanceof Date ? d : parseSafeDate(d);
  if (!dateObj || isNaN(dateObj.getTime())) return '';
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Checks if a given date string or Date falls on today (local time).
 */
export const isTodaySafe = (input: Date | string | null | undefined): boolean => {
  const targetKey = getLocalDateKey(input);
  if (!targetKey) return false;
  const todayKey = getLocalDateKey(new Date());
  return targetKey === todayKey;
};

/**
 * Checks if a given date string falls within a timestamp range (startMs to endMs).
 */
export const isDateInRangeSafe = (
  input: Date | string | null | undefined,
  startMs: number,
  endMs: number
): boolean => {
  const d = parseSafeDate(input);
  if (!d) return false;
  const t = d.getTime();
  return t >= startMs && t <= endMs;
};

/**
 * Formats time safely (e.g. "04:34 pm" or "16:34").
 */
export const formatSafeTime = (input: Date | string | null | undefined, fallback = '-'): string => {
  const d = parseSafeDate(input);
  if (!d) return fallback;
  try {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return fallback;
  }
};

/**
 * Formats date safely (e.g. "28 Nov 2026").
 */
export const formatSafeDate = (input: Date | string | null | undefined, fallback = '-'): string => {
  const d = parseSafeDate(input);
  if (!d) return fallback;
  try {
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return fallback;
  }
};

/**
 * Formats datetime safely (e.g. "28 Nov, 04:34 pm").
 */
export const formatSafeDateTime = (input: Date | string | null | undefined, fallback = '-'): string => {
  const d = parseSafeDate(input);
  if (!d) return fallback;
  try {
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return fallback;
  }
};
