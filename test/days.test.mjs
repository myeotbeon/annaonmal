// 다시 여는 날과 달력 파일
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, ics, google, carried } from '../src/days.js';
import { visit } from '../scripts/lib/fields.mjs';
import fs from 'node:fs';
import interior from '../content/interior.mjs';
const fields = []; for (const f of fs.readdirSync(new URL('../content/', import.meta.url))) fields.push((await import(`../content/${f}`)).default);
const site = 'https://annaonmal.vercel.app', dates = { start: '2027-01-05', end: '2027-01-20' };
test('고른 날짜로 울릴 날을 정한다', () => {
  assert.deepEqual(plan(interior.days, dates).map(d => [d.id, d.date]), [['start', '2027-01-04'], ['end', '2027-01-19'], ['year', '2027-12-21']]);
  assert.deepEqual(plan(interior.days, {}), []);
});
for (const f of fields) test(`${f.name}: 물어볼 날과 그만두는 말이 말 목록과 맞고, 날짜마다 부르는 이름이 있다`, () => {
  const has = id => f.words.some(w => w.id === id); assert.equal(f.words.length, new Set(f.words.map(w => w.id)).size);
  for (const id of [...f.quit, ...(f.days || []).flatMap(d => d.words)]) assert.ok(has(id), id);
  for (const d of f.days || []) if (d.of) assert.ok(f.dates[d.of], d.of);
  assert.ok(f.doc && f.scene && f.other && f.letter); const { see = [], told = [], own = {} } = f.reply, marked = [...see, ...told, ...Object.keys(own)];
  assert.equal(marked.length, new Set(marked).size); for (const id of marked) assert.ok(has(id), id); for (const [no, yes] of Object.values(own)) assert.ok(/[대래]요$/.test(no) && yes, no);   // 앱이 ‘아니래요’를 “아니라고 적었습니다”로 바꿔 쓴다
  assert.match(f.form.binds, /쓰지 않으면, 계약서에 따로 적어 두어야 확실합니다\.$/);
  for (const w of f.words) if (w.clause?.law) assert.match(w.clause.law, /(법|규칙|시행령)[^.]*제\d+조/, `${f.name} ${w.word}: 어느 법 몇 조인지 적는다`);
});
test('달력 파일: 한 줄이 75바이트를 넘지 않고, 그날 물어볼 말과 되돌아올 주소가 들어 있다', () => {
  const file = ics(plan(interior.days, dates), interior, site), whole = file.replace(/\r\n /g, '');
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.equal(file.match(/BEGIN:VEVENT/g).length, 3); assert.equal(file.match(/BEGIN:VALARM/g).length, 3); assert.match(whole, /DTSTART:20270104T090000/); assert.match(whole, /URL:https:\/\/annaonmal\.vercel\.app\/interior\/\?day=start/);
  assert.match(whole, /방수랑 배관 사진을 보내 주시나요\?/); assert.ok(!/�/.test(file));
});
test('구글 달력 주소에 같은 날과 같은 말이 들어 있다', () => {
  const u = new URL(google(plan(interior.days, dates)[0], interior, site)).searchParams; assert.equal(u.get('dates'), '20270104T090000/20270104T091500'); assert.match(u.get('details'), /\?day=start/);
});
test('계약한 뒤의 질문은 상담에서 나온 말이어도 그날 다시 묻는다', () => {
  const look = (id, day, known) => { const f = fields.find(f => f.id === id); return new URL(google(plan(f.days, dates).find(d => d.id === day), f, site, new Map(known.map((id, i) => [id, i ? 'said' : 'told'])))).searchParams; };
  const after = look('moving', 'scratch', ['notice', 'broken', 'proof']); assert.match(after.get('text'), /물어볼 말 3가지$/); assert.ok(!/상담에서 이미 나온 말/.test(after.get('details')));
  const before = look('interior', 'start', ['hidden', 'manager']); assert.match(before.get('details'), /상담에서 이미 나온 말 2가지는 계약서에 적혔는지 보세요: 덮기 전 사진, 누가 공사하는지/);
  // 링크의 # 뒤에 그 말을 실어, 적어 둔 것이 없는 폰에서 열어도 그날 화면이 같다. 그날 다시 묻는 말만 있으면 싣지 않는다
  const link = u => new URL(u.get('details').split('\n').at(-1)); assert.deepEqual(carried(link(before).hash), { said: ['manager', 'hidden'], told: ['hidden'], no: [], of: null }); assert.equal(link(before).searchParams.get('day'), 'start'); assert.equal(link(after).hash, ''); assert.equal(carried(''), null); assert.equal(carried('#again'), null);
});
test('불리한 답을 들은 말은 따로 적고, 링크에는 말의 이름과 상담 번호만 싣는다', () => {
  const f = fields.find(f => f.id === 'interior'), known = Object.assign(new Map([['cancel', 'no'], ['hidden', 'told'], ['vat', 'said']]), { of: 'ab12' }), days = { sign: '2027-01-02', ...dates };
  const at = id => { const u = new URL(google(plan(f.days, days).find(d => d.id === id), f, site, known)).searchParams, text = u.get('details'); return { title: u.get('text'), text, link: new URL(text.split('\n').at(-1)) }; };
  const sign = at('sign'); assert.ok(f.days.find(d => d.id === 'sign').words.includes('cancel')); assert.match(sign.text, /불리한 답을 들은 말 한 가지: 계약을 취소하면/); assert.doesNotMatch(sign.text, /적혔는지 보세요:[^\n]*계약을 취소하면/);
  // 계약하는 날에는 그날 물어볼 말이 아니어도 약속받은 말을 모두 싣는다. 도장을 찍기 전에 그 문장들을 계약서에 적는다
  assert.deepEqual(carried(sign.link.hash), { said: ['vat', 'hidden', 'cancel'], told: ['hidden'], no: ['cancel'], of: 'ab12' }); assert.equal(sign.link.hash, '#told=hidden&said=vat&no=cancel&of=ab12');
  const start = at('start'); assert.deepEqual(carried(start.link.hash), { said: ['hidden'], told: ['hidden'], no: [], of: 'ab12' });
  // 다시 물을 말뿐이어도 어느 상담인지는 싣는다. 다음 업체를 만나는 날에는 싣지 않는다
  assert.deepEqual(carried('#of=ab12'), { said: [], told: [], no: [], of: 'ab12' }); const [d] = visit(f), [on] = plan([d], { visit: '2027-01-05' }); assert.match(new URL(google(on, f, site, known)).searchParams.get('details'), /\?day=visit$/);
});
test('상담받는 날에는 AI 답에 가장 드문 다섯 가지를, 앞의 상담에서 나온 말이어도 다시 묻는다', () => {
  for (const f of fields) { const [d] = visit(f); assert.equal(!!d, f.id !== 'funeral', f.name); if (!d) continue;
    assert.equal(d.words.length, 5); assert.equal(f.dates[d.of], d.name); const [on] = plan([d], { visit: '2027-01-05' }); assert.equal(on.date, '2027-01-05');
    const u = new URL(google(on, f, site, new Map(d.words.map(id => [id, 'told'])))).searchParams; assert.match(u.get('text'), /^상담받는 날: 물어볼 말 5가지$/); assert.match(u.get('details'), /\?day=visit$/); }
});
