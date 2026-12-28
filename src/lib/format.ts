export function formatXof(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return `${safe.toLocaleString('fr-FR')} FCFA`;
}

export function formatShortXof(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  if (safe >= 1_000_000) {
    return `${(safe / 1_000_000).toFixed(1).replace('.', ',')}M F`;
  }
  if (safe >= 1_000) {
    return `${Math.round(safe / 1_000)}k F`;
  }
  return `${safe} F`;
}

export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem === 0 ? `${h}h` : `${h}h${String(rem).padStart(2, '0')}`;
}

export function formatElapsedSince(startMs: number | undefined, nowMs: number): string {
  if (!startMs || startMs <= 0) return '—';
  const diffMin = Math.max(0, Math.floor((nowMs - startMs) / 60000));
  return formatDuration(diffMin);
}

export function elapsedMinutes(startMs: number | undefined, nowMs: number): number {
  if (!startMs || startMs <= 0) return 0;
  return Math.max(0, Math.floor((nowMs - startMs) / 60000));
}

export function formatClockTime(ms: number | undefined): string {
  if (!ms || ms <= 0) return '—';
  return new Date(ms).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTime(ms: number | undefined): string {
  if (!ms || ms <= 0) return '—';
  return new Date(ms).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTicketNumber(seq: number, year = new Date().getFullYear()): string {
  return `LAV-${year}-${String(seq).padStart(4, '0')}`;
}

export function formatReceiptNumber(seq: number, year = new Date().getFullYear()): string {
  return `REC-${year}-${String(seq).padStart(4, '0')}`;
}

export function clampStr(val: string | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

export function clampInt(val: number | undefined, min: number, max: number): number {
  const n = Math.round(Number(val ?? min));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

/** Local calendar day key in YYYY-MM-DD format. */
export function getDayKey(ms = Date.now()): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns an employee's effective wash count for the given local day.
 * Automatically returns 0 once midnight passes without needing a scheduled job.
 */
export function getEmployeeCompletedToday(
  emp: { completedTodayCount?: number; lastCompletedDayKey?: string },
  todayKey = getDayKey(),
): number {
  if (!emp.lastCompletedDayKey || emp.lastCompletedDayKey !== todayKey) {
    return 0;
  }
  return Math.max(0, Number(emp.completedTodayCount ?? 0));
}
