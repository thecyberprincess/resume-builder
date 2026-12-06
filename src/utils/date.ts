export function formatDate(val: string): string {
  if (!val) return '';
  const [y, m] = val.split('-');
  if (!y) return val;
  if (m) return `${y}.${m.padStart(2, '0')}`;
  return y;
}

export function dateRange(start: string, end: string, current?: boolean): string {
  const s = formatDate(start);
  const e = current ? '至今' : formatDate(end);
  if (s && e) return `${s} — ${e}`;
  return s || e || '';
}
