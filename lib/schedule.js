/**
 * Wall-clock scheduling.
 *
 * The panel edits a weekday and a time in a named zone, so the next run is an
 * instant computed from local wall clock, never a fixed 7-day interval: a zone
 * with daylight saving would drift an hour twice a year.
 *
 * `Intl` supplies the zone offset for an instant; converting a local wall clock
 * to an instant takes two passes because the offset depends on the instant the
 * answer is. For a zone without DST (America/Sao_Paulo since 2019) one pass is
 * already right, and the second changes nothing.
 *
 * @module @kara/dsh-command-code-models/schedule
 */

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MINUTE_MS = 60_000;

/**
 * Whether the runtime knows this IANA zone.
 *
 * @param {unknown} zone
 * @returns {boolean}
 */
export function isTimeZone(zone) {
  if (typeof zone !== 'string' || zone.length === 0) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Parse `HH:MM` into hour and minute.
 *
 * @param {unknown} text
 * @returns {{hour: number, minute: number} | undefined}
 */
export function parseTime(text) {
  if (typeof text !== 'string') return undefined;
  const match = TIME.exec(text.trim());
  if (match === null) return undefined;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

/**
 * Local wall clock of an instant in a zone.
 *
 * @param {Date} instant
 * @param {string} timeZone
 * @returns {{year: number, month: number, day: number, hour: number, minute: number, second: number}}
 */
export function partsInZone(instant, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = Object.fromEntries(
    formatter
      .formatToParts(instant)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    // Some ICU builds render midnight as 24.
    hour: Number(parts.hour) === 24 ? 0 : Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

/**
 * Offset of a zone at an instant, in minutes east of UTC.
 *
 * @param {Date} instant
 * @param {string} timeZone
 * @returns {number}
 */
export function offsetMinutes(instant, timeZone) {
  const parts = partsInZone(instant, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  const whole = Math.floor(instant.getTime() / 1000) * 1000;
  return Math.round((asUtc - whole) / MINUTE_MS);
}

/**
 * Add whole days to a local date, keeping the calendar honest across months.
 *
 * @param {{year: number, month: number, day: number}} date
 * @param {number} days
 * @returns {{year: number, month: number, day: number}}
 */
export function addDays(date, days) {
  const utc = new Date(Date.UTC(date.year, date.month - 1, date.day));
  utc.setUTCDate(utc.getUTCDate() + days);
  return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate() };
}

/**
 * Instant of a local wall clock in a zone.
 *
 * @param {{year: number, month: number, day: number, hour: number, minute: number}} local
 * @param {string} timeZone
 * @returns {Date}
 */
export function zonedToInstant(local, timeZone) {
  const naive = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, 0);
  let instant = naive - offsetMinutes(new Date(naive), timeZone) * MINUTE_MS;
  for (let pass = 0; pass < 2; pass += 1) {
    const offset = offsetMinutes(new Date(instant), timeZone);
    const next = naive - offset * MINUTE_MS;
    if (next === instant) break;
    instant = next;
  }
  return new Date(instant);
}

/**
 * Next occurrence of the schedule after an instant.
 *
 * @param {{weekday?: number, time?: string, timeZone?: string}} schedule
 * @param {Date} [from]
 * @returns {Date | undefined} undefined when the schedule is not usable
 */
export function nextOccurrence(schedule, from = new Date()) {
  const time = parseTime(schedule?.time);
  const zone = schedule?.timeZone;
  const weekday = Number(schedule?.weekday);
  if (time === undefined || !isTimeZone(zone)) return undefined;
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return undefined;

  const local = partsInZone(from, zone);
  const today = new Date(Date.UTC(local.year, local.month - 1, local.day));
  const shift = (weekday - today.getUTCDay() + 7) % 7;
  let date = addDays({ year: local.year, month: local.month, day: local.day }, shift);
  let instant = zonedToInstant({ ...date, hour: time.hour, minute: time.minute }, zone);
  if (instant.getTime() <= from.getTime()) {
    date = addDays(date, 7);
    instant = zonedToInstant({ ...date, hour: time.hour, minute: time.minute }, zone);
  }
  return instant;
}

/**
 * Whether the schedule has come due: the next occurrence after the last
 * refresh already happened. That covers the normal weekly tick and a harness
 * that was off at the scheduled time, with the same predicate.
 *
 * @param {object} input
 * @param {object} input.schedule
 * @param {Date | number | null | undefined} input.lastRunAt
 * @param {Date} [now]
 * @returns {boolean}
 */
export function isDue({ schedule, lastRunAt }, now = new Date()) {
  if (schedule?.enabled !== true) return false;
  const base =
    lastRunAt === null || lastRunAt === undefined
      ? new Date(0)
      : lastRunAt instanceof Date
        ? lastRunAt
        : new Date(lastRunAt);
  if (Number.isNaN(base.getTime())) return false;
  const next = nextOccurrence(schedule, base);
  if (next === undefined) return false;
  return next.getTime() <= now.getTime();
}
