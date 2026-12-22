// 다시 여는 날과 달력 파일
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, ics, google } from '../src/days.js';
import interior from '../content/interior.mjs';
const site = 'https://annaonmal.vercel.app', dates = { start: '2027-01-05', end: '2027-01-20' };
test('고른 날짜로 울릴 날을 정한다', () => {
  assert.deepEqual(plan(interior.days, dates).map(d => [d.id, d.date]), [['start', '2027-01-04'], ['end', '2027-01-19'], ['year', '2027-12-21']]);
  assert.deepEqual(plan(interior.days, {}), []);
});
test('날마다 물을 말이 모두 말 목록에 있다', () => { for (const d of interior.days) for (const id of d.words) assert.ok(interior.words.some(w => w.id === id), id); });
test('달력 파일: 한 줄이 75바이트를 넘지 않고, 그날 물을 말과 되돌아올 주소가 들어 있다', () => {
  const file = ics(plan(interior.days, dates), interior, site), whole = file.replace(/\r\n /g, '');
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.equal(file.match(/BEGIN:VEVENT/g).length, 3); assert.equal(file.match(/BEGIN:VALARM/g).length, 3); assert.match(whole, /DTSTART:20270104T090000/); assert.match(whole, /URL:https:\/\/annaonmal\.vercel\.app\/interior\/\?day=start/);
  assert.match(whole, /방수랑 배관 사진을 보내 주시나요\?/); assert.ok(!/�/.test(file));
});
test('구글 달력 주소에 같은 날과 같은 말이 들어 있다', () => {
  const u = new URL(google(plan(interior.days, dates)[0], interior, site)).searchParams; assert.equal(u.get('dates'), '20270104T090000/20270104T091500'); assert.match(u.get('details'), /\?day=start/);
});
