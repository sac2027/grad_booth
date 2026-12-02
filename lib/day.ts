/** Riyadh is UTC+3 all year (no DST). */
const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;

/**
 * Booth-day key in Asia/Riyadh time, e.g. "2026-12-03".
 * A day starts at `resetHour` (default 04:00) so late plays still count for the same booth day.
 */
export function dayKey(now = Date.now(), resetHour = 4): string {
  return new Date(now + RIYADH_OFFSET_MS - resetHour * 3600_000).toISOString().slice(0, 10);
}
