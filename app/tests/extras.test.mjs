import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_NOTICE_IDS, addYear, daysLeft, isDate, noticePlan, parseReminders } from '../src/app/maintenance.ts';
import { rankCities } from '../src/app/ranking.ts';
import { dictionaryKeys, t } from '../src/app/i18n.ts';

test('bakım: gün hesabı yaz saatinden ve saatten etkilenmez', () => {
  const now = new Date(2026, 11, 23, 23, 59);
  assert.equal(daysLeft('2026-12-23', now), 0);
  assert.equal(daysLeft('2026-12-24', now), 1);
  assert.equal(daysLeft('2026-12-16', now), -7);
  assert.equal(daysLeft('2027-12-23', now), 365);
});

test('bakım: geçersiz tarihler reddedilir', () => {
  for (const bad of ['', '2027-02-30', '2027-13-01', '27-01-01', '1999-01-01', '2101-01-01', 'abc', null, 5])
    assert.equal(isDate(bad), false, String(bad));
  assert.equal(isDate('2028-02-29'), true);
  assert.equal(daysLeft('2027-02-30'), null);
});

test('bakım: bir yıl erteleme, 29 Şubat dahil', () => {
  assert.equal(addYear('2026-12-31'), '2027-12-31');
  assert.equal(addYear('2028-02-29'), '2029-02-28');
  assert.equal(addYear('bozuk'), 'bozuk');
});

test('bakım: yalnızca gelecekteki bildirimler kurulur', () => {
  const now = new Date(2026, 11, 23, 12);
  const plan = noticePlan({ muayene: '2027-01-15', sigorta: '2026-12-26', kasko: '2026-12-24', yag: '2020-01-01' }, now);
  assert.deepEqual(plan.map(n => [n.key, n.daysBefore]), [['muayene', 7], ['muayene', 1], ['sigorta', 1]]);
  assert.equal(plan[0].at.getTime(), new Date(2027, 0, 8, 10).getTime());
  assert.ok(plan.every(n => n.at > now));
});

test('bakım: bildirim numaraları benzersiz ve iptal listesinde', () => {
  assert.equal(new Set(ALL_NOTICE_IDS).size, 8);
  const plan = noticePlan({ muayene: '2030-01-01', sigorta: '2030-01-01', kasko: '2030-01-01', yag: '2030-01-01' });
  assert.deepEqual(plan.map(n => n.id).sort(), [...ALL_NOTICE_IDS].sort());
});

test('bakım: bozuk kayıt temizlenir', () => {
  assert.deepEqual(parseReminders(null), {});
  assert.deepEqual(parseReminders('x'), {});
  assert.deepEqual(parseReminders({ muayene: '2027-01-01', sigorta: 'yarın', hack: '2027-01-01' }), { muayene: '2027-01-01' });
});

const city = (name, benzin) => ({ name, benzin, motorin: null, lpg: 30, changedAt: '' });
const prices = { izmir: city('İzmir', 77), canakkale: city('Çanakkale', 75), bursa: city('Bursa', 77), van: city('Van', 80), x: city('Boş', null) };

test('sıralama: ucuzdan pahalıya, eşit fiyat eşit sıra, fiyatsız il yok', () => {
  assert.deepEqual(rankCities(prices, 'benzin').map(c => [c.name, c.rank]), [['Çanakkale', 1], ['Bursa', 2], ['İzmir', 2], ['Van', 4]]);
  assert.deepEqual(rankCities(prices, 'benzin', true).map(c => c.name), ['Van', 'Bursa', 'İzmir', 'Çanakkale']);
  assert.deepEqual(rankCities(prices, 'motorin'), []);
});

test('sıralama: arama Türkçe harf duyarsız ve sırayı korur', () => {
  assert.deepEqual(rankCities(prices, 'benzin', false, ' canak ').map(c => c.slug), ['canakkale']);
  assert.deepEqual(rankCities(prices, 'benzin', false, 'IZM').map(c => [c.slug, c.rank]), [['izmir', 2]]);
  assert.deepEqual(rankCities(prices, 'benzin', false, 'zzz'), []);
});

test('yeni metinler iki dilde de var', () => {
  assert.deepEqual([...dictionaryKeys('tr')].sort(), [...dictionaryKeys('en')].sort());
  for (const lang of ['tr', 'en'])
    for (const key of ['nav.price', 'nav.cities', 'nav.tools', 'nav.settings', 'care.muayene', 'care.sigorta', 'care.kasko', 'care.yag'])
      assert.notEqual(t(key, {}, lang), key);
});

test('Hatırlatma süresi seçilebilir; 1 gün önceki bildirim her zaman kalır', () => {
  const now = new Date(2027, 0, 1);
  const days = lead => noticePlan({ kasko: '2027-03-15' }, now, lead).map(n => n.daysBefore);
  assert.deepEqual(days(30), [30, 1]);
  assert.deepEqual(days(1), [1]);
  assert.deepEqual(noticePlan({ kasko: '2027-03-15' }, now).map(n => n.daysBefore), [7, 1]);
  for (const n of noticePlan({ kasko: '2027-03-15' }, now, 14)) assert.ok(ALL_NOTICE_IDS.includes(n.id));
});
