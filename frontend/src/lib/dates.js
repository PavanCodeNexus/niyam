// Date helpers. Niyam's recap day and reading times are always IST (UTC+5:30).

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function istParts(dateObj) {
  const shifted = new Date(dateObj.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function pad(n) {
  return String(n).padStart(2, '0');
}

/** Today's date in IST as YYYY-MM-DD. */
export function todayIST() {
  const { year, month, day } = istParts(new Date());
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Parse YYYY-MM-DD as midday IST so formatting never crosses a day boundary. */
function parseDateOnly(dateStr) {
  const [y, m, d] = String(dateStr || '').split('-').map(Number);
  if (!y || !m || !d) return null;
  const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0) - IST_OFFSET_MS);
  return Number.isNaN(dateObj.getTime()) ? null : dateObj;
}

export function formatDate(dateStr, language = 'en', opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const dateObj = parseDateOnly(dateStr);
  if (!dateObj) return dateStr || '';
  return new Intl.DateTimeFormat(language === 'kn' ? 'kn-IN' : 'en-IN', {
    ...opts,
    timeZone: 'Asia/Kolkata',
  }).format(dateObj);
}

export function formatDateTime(iso, language = 'en') {
  if (!iso) return '';
  const dateObj = new Date(iso);
  if (Number.isNaN(dateObj.getTime())) return '';
  const locale = language === 'kn' ? 'kn-IN' : 'en-IN';
  const options = {
    day: 'numeric',
    month: language === 'kn' ? 'long' : 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  };
  const formatter = new Intl.DateTimeFormat(locale, options);
  if (language !== 'kn') return formatter.format(dateObj);
  // Kannada ICU prints "ಡಿಸೆಂ 30,2026" without a space; rebuild as "30 ಡಿಸೆಂಬರ್ 2026, 8:37 PM".
  const parts = {};
  for (const part of formatter.formatToParts(dateObj)) {
    if (part.type !== 'literal') parts[part.type] = part.value;
  }
  const time = [parts.hour, parts.minute].filter(Boolean).join(':');
  const suffix = parts.dayPeriod ? ` ${parts.dayPeriod}` : '';
  return `${parts.day} ${parts.month} ${parts.year}, ${time}${suffix}`;
}

/** Supabase returns TIME as "HH:MM:SS"; <input type="time"> wants "HH:MM". */
export function normalizeReadTime(value) {
  if (!value) return '';
  return String(value).slice(0, 5);
}

/** Consecutive IST days with an opened/completed recap, ending today (or yesterday). */
export function computeStreak(activeDates, today = todayIST()) {
  const active = new Set(activeDates || []);
  if (active.size === 0) return 0;
  const [y, m, d] = today.split('-').map(Number);
  let cursor = Date.UTC(y, m - 1, d, 6, 30, 0); // midday IST in UTC ms
  const dayStr = (ms) => {
    const { year, month, day } = istParts(new Date(ms));
    return `${year}-${pad(month)}-${pad(day)}`;
  };
  // Don't drop the streak before today's recap has been read.
  if (!active.has(dayStr(cursor))) cursor -= 86400000;
  let count = 0;
  while (active.has(dayStr(cursor))) {
    count += 1;
    cursor -= 86400000;
  }
  return count;
}
