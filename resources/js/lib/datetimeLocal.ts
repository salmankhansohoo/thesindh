/** Parse values stored from MySQL date / datetime columns or HTML date inputs (local calendar semantics). */
export function parseStoredDate(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }

  const m2 = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m2) {
    return new Date(+m2[1], +m2[2] - 1, +m2[3], +m2[4], +m2[5], m2[6] ? +m2[6] : 0, 0);
  }

  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t);
}

/** Format for MySQL `date` / Laravel `date` rule (local date, no timezone shift). */
export function formatLocalDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Format for MySQL `datetime` columns (local time). */
export function formatLocalDateTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = formatLocalDate(d);
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  return `${date} ${time}`;
}
