import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ago, shortDate } from '../src/app/format.ts';

// Node runs each test file in its own process. Keep the viewer west of UTC so
// Turkey, UTC and the viewer do not all cross midnight at the same instant.
process.env.TZ = 'America/New_York';

test('recent updates keep their minute labels across local midnight', () => {
  const update = '2026-12-31T23:59:00-05:00';
  assert.equal(ago(update, new Date('2027-01-01T00:00:00-05:00')), 'az önce');
  assert.equal(ago(update, new Date('2027-01-01T00:09:00-05:00')), '10 dk önce');
});

test('an older update becomes dün at the viewer’s New Year midnight', () => {
  // These Turkey-offset timestamps are all January 1 in Istanbul and in UTC.
  // In New York the update is at 22:00 on December 31.
  const update = '2027-01-01T06:00:00+03:00';
  const beforeMidnight = new Date('2027-01-01T07:59:59+03:00');
  const midnight = new Date('2027-01-01T08:00:00+03:00');

  assert.equal(ago(update, beforeMidnight), '2 saat önce');
  assert.equal(ago(update, midnight), 'dün');
  assert.equal(shortDate(beforeMidnight), '31 Ara');
  assert.equal(shortDate(midnight), '1 Oca');
});

test('the day count and seven-day cutoff use local calendar dates', () => {
  const update = '2028-02-29T23:00:00-05:00';
  assert.equal(ago(update, new Date('2028-03-02T00:05:00-05:00')), '2 gün önce');
  assert.equal(ago(update, new Date('2028-03-06T23:00:00-05:00')), '6 gün önce');
  assert.equal(ago(update, new Date('2028-03-07T00:05:00-05:00')), '29 Şubat');
});
