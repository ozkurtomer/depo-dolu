import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestCity, stationsUrl } from '../src/app/location.ts';
import { recordOpen } from '../src/app/review.ts';

test('konumdan il: merkezler ve yurt dışı', () => {
  assert.equal(nearestCity(40.19, 29.06), 'bursa');
  assert.equal(nearestCity(39.93, 32.86), 'ankara');
  assert.equal(nearestCity(41.02, 29.10), 'istanbul-anadolu');
  assert.equal(nearestCity(52.52, 13.40), null);
});

test('istasyon araması platforma göre harita açar', () => {
  assert.match(stationsUrl('ios'), /^https:\/\/maps\.apple\.com/);
  assert.match(stationsUrl('android'), /^https:\/\/www\.google\.com\/maps/);
});

test('puan isteği: 5 açılış ve 3 günden sonra, bir kez', () => {
  const day = 86400000;
  let state = null;
  const asks = [0, 0, 0, 0, 0, 4, 5].map(d => {
    const r = recordOpen(state, d * day);
    state = r.state;
    return r.ask;
  });
  assert.deepEqual(asks, [false, false, false, false, false, true, false]);
});
