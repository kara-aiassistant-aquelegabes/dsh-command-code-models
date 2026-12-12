import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  isDue,
  isTimeZone,
  nextOccurrence,
  offsetMinutes,
  planTick,
  parseTime,
  partsInZone,
  zonedToInstant,
} from '../lib/schedule.js';

const SAO_PAULO = { weekday: 0, time: '03:00', timeZone: 'America/Sao_Paulo' };
const NEW_YORK = { weekday: 1, time: '09:00', timeZone: 'America/New_York' };

test('parseTime accepts 24-hour HH:MM and refuses the rest', () => {
  assert.deepEqual(parseTime('03:00'), { hour: 3, minute: 0 });
  assert.deepEqual(parseTime(' 23:59 '), { hour: 23, minute: 59 });
  for (const bad of ['3:00', '24:00', '03:60', '', '0300', undefined, null, 300]) {
    assert.equal(parseTime(bad), undefined, `${String(bad)} must not parse`);
  }
});

test('isTimeZone knows IANA names and refuses nonsense', () => {
  assert.equal(isTimeZone('America/Sao_Paulo'), true);
  assert.equal(isTimeZone('UTC'), true);
  assert.equal(isTimeZone('Mars/Olympus'), false);
  assert.equal(isTimeZone(''), false);
  assert.equal(isTimeZone(undefined), false);
});

test('offsetMinutes reads the zone offset of an instant', () => {
  // Sao Paulo dropped daylight saving in 2019: -03:00 all year.
  assert.equal(offsetMinutes(new Date('2026-01-15T12:00:00Z'), 'America/Sao_Paulo'), -180);
  assert.equal(offsetMinutes(new Date('2026-07-15T12:00:00Z'), 'America/Sao_Paulo'), -180);
  assert.equal(offsetMinutes(new Date('2027-03-08T13:00:00Z'), 'America/New_York'), -300); // EST
  assert.equal(offsetMinutes(new Date('2027-03-15T13:00:00Z'), 'America/New_York'), -240); // EDT
});

test('zonedToInstant round-trips a local wall clock', () => {
  const instant = zonedToInstant({ year: 2026, month: 12, day: 6, hour: 3, minute: 0 }, 'America/Sao_Paulo');
  assert.equal(instant.toISOString(), '2026-12-06T06:00:00.000Z');
  assert.deepEqual(partsInZone(instant, 'America/Sao_Paulo'), {
    year: 2026,
    month: 12,
    day: 6,
    hour: 3,
    minute: 0,
    second: 0,
  });
});

test('addDays crosses months and years', () => {
  assert.deepEqual(addDays({ year: 2026, month: 12, day: 31 }, 1), { year: 2027, month: 1, day: 1 });
  assert.deepEqual(addDays({ year: 2027, month: 3, day: 1 }, -1), { year: 2027, month: 2, day: 28 });
});

test('nextOccurrence lands on the next Sunday 03:00 in Sao Paulo', () => {
  // Friday 2026-12-05 17:00 in Sao Paulo.
  const from = new Date('2026-12-05T20:00:00Z');
  assert.equal(nextOccurrence(SAO_PAULO, from).toISOString(), '2026-12-06T06:00:00.000Z');
});

test('nextOccurrence skips a whole week when today is the day but the time passed', () => {
  // Sunday 2026-12-06 04:00 in Sao Paulo, one hour after the 03:00 run.
  const from = new Date('2026-12-06T07:00:00Z');
  assert.equal(nextOccurrence(SAO_PAULO, from).toISOString(), '2026-12-13T06:00:00.000Z');
});

test('nextOccurrence fires today when the time has not come yet', () => {
  // Sunday 2026-12-06 00:30 in Sao Paulo: 02:30 local is still ahead.
  const from = new Date('2026-12-06T03:30:00Z');
  assert.equal(nextOccurrence(SAO_PAULO, from).toISOString(), '2026-12-06T06:00:00.000Z');
});

test('a wall-clock schedule holds its local hour across a DST transition', () => {
  // US daylight saving 2027 starts on Sunday 14 March.
  const before = nextOccurrence(NEW_YORK, new Date('2027-03-05T12:00:00Z'));
  assert.equal(before.toISOString(), '2027-03-08T14:00:00.000Z'); // Monday 09:00 EST
  const after = nextOccurrence(NEW_YORK, new Date('2027-03-12T12:00:00Z'));
  assert.equal(after.toISOString(), '2027-03-15T13:00:00.000Z'); // Monday 09:00 EDT
  assert.equal(partsInZone(before, 'America/New_York').hour, 9);
  assert.equal(partsInZone(after, 'America/New_York').hour, 9);
});

test('nextOccurrence refuses a schedule it cannot read', () => {
  assert.equal(nextOccurrence({ weekday: 0, time: '25:00', timeZone: 'America/Sao_Paulo' }), undefined);
  assert.equal(nextOccurrence({ weekday: 9, time: '03:00', timeZone: 'America/Sao_Paulo' }), undefined);
  assert.equal(nextOccurrence({ weekday: 0, time: '03:00', timeZone: 'Mars/Olympus' }), undefined);
});

test('isDue covers the weekly tick and the missed window', () => {
  const now = new Date('2026-12-06T07:00:00Z'); // Sunday, right after the run
  assert.equal(isDue({ schedule: { ...SAO_PAULO, enabled: true }, lastRunAt: null }, now), true);
  assert.equal(
    isDue({ schedule: { ...SAO_PAULO, enabled: true }, lastRunAt: new Date('2026-11-29T06:05:00Z') }, now),
    true,
    'a week passed since the last run',
  );
  assert.equal(
    isDue({ schedule: { ...SAO_PAULO, enabled: true }, lastRunAt: new Date('2026-12-06T06:05:00Z') }, now),
    false,
    'today run already happened',
  );
  assert.equal(
    isDue({ schedule: { ...SAO_PAULO, enabled: false }, lastRunAt: null }, now),
    false,
    'a disabled schedule is never due',
  );
});

test('planTick runs the weekly window and calls a late one a catch-up', () => {
  const schedule = { ...SAO_PAULO, enabled: true, retryMinutes: 60, maxRetries: 3 };
  const lastOkAt = '2026-12-06T06:05:00.000Z'; // the previous Sunday, just after the run

  const early = planTick({ schedule, lastOkAt, now: new Date('2026-12-10T12:00:00Z') });
  assert.equal(early.run, false);
  assert.equal(early.reason, 'not-due');

  const onTime = planTick({ schedule, lastOkAt, grace: 600_000, now: new Date('2026-12-13T06:05:00Z') });
  assert.equal(onTime.run, true);
  assert.equal(onTime.trigger, 'schedule');

  const late = planTick({ schedule, lastOkAt, grace: 600_000, now: new Date('2026-12-13T06:30:00Z') });
  assert.equal(late.run, true);
  assert.equal(late.trigger, 'catchup');
});

test('planTick has no window before the first successful run', () => {
  const schedule = { ...SAO_PAULO, enabled: true };
  const first = planTick({ schedule, lastOkAt: null, now: new Date('2026-12-13T06:30:00Z') });
  assert.equal(first.run, true);
  assert.equal(first.trigger, 'schedule');
  assert.equal(first.late, 0);
});

test('planTick spaces the attempts of a failed window', () => {
  const schedule = { ...SAO_PAULO, enabled: true, retryMinutes: 60, maxRetries: 3 };
  const lastOkAt = '2026-12-06T06:05:00.000Z';
  const lastAttempt = { status: 'failed', finishedAt: '2026-12-13T06:10:00.000Z' };

  const soon = planTick({ schedule, lastOkAt, lastAttempt, failures: 1, now: new Date('2026-12-13T06:30:00Z') });
  assert.equal(soon.run, false, 'thirty seconds after a failure is too early');
  assert.equal(soon.reason, 'backoff');
  assert.equal(soon.retryAt.toISOString(), '2026-12-13T07:10:00.000Z');

  const later = planTick({ schedule, lastOkAt, lastAttempt, failures: 1, now: new Date('2026-12-13T07:15:00Z') });
  assert.equal(later.run, true, 'past the backoff the open window is retried again');
  assert.equal(later.trigger, 'catchup');

  const immediate = planTick({
    schedule: { ...schedule, retryMinutes: 0 },
    lastOkAt,
    lastAttempt,
    failures: 1,
    now: new Date('2026-12-13T06:11:00Z'),
  });
  assert.equal(immediate.run, true, 'zero minutes means retry on the next tick');
});

test('planTick abandons the window after the configured failures', () => {
  const schedule = { ...SAO_PAULO, enabled: true, retryMinutes: 60, maxRetries: 3 };
  const lastOkAt = '2026-12-06T06:05:00.000Z';
  const lastAttempt = { status: 'failed', finishedAt: '2026-12-13T06:10:00.000Z' };

  const givenUp = planTick({ schedule, lastOkAt, lastAttempt, failures: 3, now: new Date('2026-12-13T09:00:00Z') });
  assert.equal(givenUp.run, false);
  assert.equal(givenUp.reason, 'gave-up');
  assert.equal(givenUp.retryAt.toISOString(), '2026-12-20T06:00:00.000Z', 'the next window reopens it');

  const reopened = planTick({ schedule, lastOkAt, lastAttempt, failures: 3, now: new Date('2026-12-20T06:05:00Z') });
  assert.equal(reopened.run, true);
  assert.equal(reopened.trigger, 'catchup', 'the window behind it is still the one that failed');
});

test('planTick keeps catch-up off and stays silent when disabled', () => {
  const lastOkAt = '2026-12-06T06:05:00.000Z';
  const off = planTick({
    schedule: { ...SAO_PAULO, enabled: true, catchUp: false },
    lastOkAt,
    grace: 600_000,
    now: new Date('2026-12-13T06:30:00Z'),
  });
  assert.equal(off.run, false);
  assert.equal(off.reason, 'catch-up-off');

  const disabled = planTick({
    schedule: { ...SAO_PAULO, enabled: false },
    lastOkAt,
    now: new Date('2026-12-13T06:30:00Z'),
  });
  assert.equal(disabled.run, false);
  assert.equal(disabled.reason, 'disabled');
});
