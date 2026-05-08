import { Activity } from "../types";

/**
 * Parse a free-form duration string into minutes. Returns null if unparseable.
 *
 * Accepts:
 *   "90"        → 90
 *   "90m"       → 90
 *   "1h"        → 60
 *   "1.5h"      → 90
 *   "1h30"      → 90
 *   "1h 30m"    → 90
 *   "1h30m"    → 90
 *   "2h 5"      → 125
 */
export function parseDuration(input: string): number | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;

  // Pure number — interpret as minutes.
  const pure = /^(\d+(?:\.\d+)?)$/.exec(s);
  if (pure) return Math.round(parseFloat(pure[1]));

  // Decimal hours: "1.5h"
  const decH = /^(\d+(?:\.\d+)?)\s*h$/.exec(s);
  if (decH) return Math.round(parseFloat(decH[1]) * 60);

  // Pure minutes: "45m"
  const m = /^(\d+)\s*m$/.exec(s);
  if (m) return parseInt(m[1], 10);

  // Hours + optional minutes: "1h", "1h30", "1h 30m", "1h30m", "2h 5"
  const hm = /^(\d+)\s*h\s*(\d+)?\s*m?$/.exec(s);
  if (hm) {
    const hours = parseInt(hm[1], 10);
    const mins = hm[2] ? parseInt(hm[2], 10) : 0;
    return hours * 60 + mins;
  }

  return null;
}

/** "10:30" → 630. Returns NaN on bad input. */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

/** Inverse of timeToMinutes — wraps modulo 24h. */
export function minutesToTime(minutes: number): string {
  const total = ((minutes % 1440) + 1440) % 1440; // wrap into [0, 1440)
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Compute the end time of an activity given start + duration in minutes. */
export function getEndTime(startTime: string, durationMinutes: number): string {
  const start = timeToMinutes(startTime);
  if (Number.isNaN(start)) return startTime;
  return minutesToTime(start + durationMinutes);
}

/** Sum of all activity durations on a day, in minutes. */
export function sumDurations(activities: Activity[]): number {
  return activities.reduce((sum, a) => sum + (a.duration || 0), 0);
}

/**
 * If `current` starts before `prev` ends, return the overlap in minutes.
 * Both activities must have startTime + duration on prev. Returns null otherwise.
 *
 * Wrap-around (e.g. prev ends after midnight) is treated as no overlap to
 * avoid false positives — overnight activities shouldn't trigger a warning.
 */
export function getOverlapMinutes(
  prev: Activity,
  current: Activity
): number | null {
  if (!prev.startTime || !prev.duration || !current.startTime) return null;
  const prevStart = timeToMinutes(prev.startTime);
  const currentStart = timeToMinutes(current.startTime);
  if (Number.isNaN(prevStart) || Number.isNaN(currentStart)) return null;
  const prevEnd = prevStart + prev.duration;
  if (prevEnd >= 1440) return null; // crosses midnight — skip
  if (currentStart >= prevEnd) return null;
  if (currentStart < prevStart) return null; // current starts before prev — different ordering issue
  return prevEnd - currentStart;
}
