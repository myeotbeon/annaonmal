// 새로 잰 주를 더해 다시 세기: 셈(count.mjs), 서버(api/week.mjs), 화면에 적는 말(fresh.js)
import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { recount, rowsOf, sum } from '../scripts/lib/count.mjs';
import handler from '../api/week.mjs';
import { fresh } from '../src/fresh.js';
import interior from '../content/interior.mjs';
import data from '../data/interior.json' with { type: 'json' };

// ── 셈: 말 둘, 질문 둘, 저장해 둔 두 주 ──
const field = { slugs: ['a', 'b'], words: [{ id: 'bond', ai: [/보증보험/] }, { id: 'vat', ai: [/부가세/] }] };
const base = {
  weeks: ['2026-12-13', '2026-12-20'], questions: [{ slug: 'a' }, { slug: 'b' }], cells: { '2026-12-13': [2, 1], '2026-12-20': [1, 1] },
  words: { bond: { marks: [0, 4] }, vat: { marks: [2] } }   // 답 번호 0,1은 13일 a, 2는 13일 b, 3은 20일 a, 4는 20일 b
};
const reply = (week, ...texts) => ({ week_start: week, question: { text: '업체 추천해 줘' }, models: [{ model_id: 'm', name: 'AI' }], responses: texts.map(t => ({ model_id: 'm', response_text: t, entities: [] })) });
const server = (newest, table) => async (slug, week = newest) => table[week]?.[slug] ?? reply(week);

test('답 번호로 측정 주와 질문을 되찾는다', () => {
  assert.deepEqual(rowsOf(base).map(r => `${r.week.slice(-2)}${r.slug}:${r.said}`), ['13a:bond', '13a:', '13b:vat', '20a:', '20b:bond']);
  assert.deepEqual(sum(rowsOf(base), ['bond', 'vat']).questions.a, { answers: 3, words: { bond: 1, vat: 0 } });
});
test('실제 자료에서도 줄로 풀어 센 값이 같다', () => {
  const all = sum(rowsOf(data), interior.words.map(w => w.id)); assert.equal(all.answers, data.answers);
  for (const w of interior.words) { assert.equal(all.words[w.id], data.words[w.id].n, w.id); for (const q of data.questions) assert.equal(all.questions[q.slug].words[w.id], data.words[w.id].questions[q.slug] || 0); }
});
test('새 주가 없으면 저장해 둔 값 그대로다', async () => {
  const r = await recount(field, base, server('2026-12-20', {}));
  assert.deepEqual([r.weeks, r.answers, r.words, r.added], [base.weeks, 5, { bond: 2, vat: 1 }, []]);
});
test('새 주를 더하고 가장 오래된 주를 뺀다', async () => {
  const r = await recount(field, base, server('2026-12-27', { '2026-12-27': { a: reply('2026-12-27', '하자이행보증보험 증권을 받으세요.', '부가세가 들어 있는지 확인하세요.'), b: reply('2026-12-27', '시공 사례를 보고 고르세요.') } }));
  assert.deepEqual(r.weeks, ['2026-12-20', '2026-12-27']); assert.equal(r.answers, 5); assert.deepEqual(r.words, { bond: 2, vat: 1 });
  assert.deepEqual(r.questions.a, { answers: 3, words: { bond: 1, vat: 1 } }); assert.deepEqual(r.added, [{ week: '2026-12-27', answers: 3 }]);
});
test('새 주의 답이 아직 비었으면 셈에 넣지 않고, 비었다고 알려 준다', async () => {
  const r = await recount(field, base, server('2026-12-27', {}));
  assert.deepEqual([r.weeks, r.answers, r.added], [base.weeks, 5, [{ week: '2026-12-27', answers: 0 }]]);
});

test('재기를 끝낸 질문은 건너뛰고, 아직 재는 질문으로 가장 최근 주를 안다', async () => {
  const ask = async (slug, week = '2026-12-27') => slug === 'a' ? null : week === '2026-12-27' ? reply(week, '부가세가 들어 있는지 확인하세요.') : reply(week);
  const r = await recount(field, base, ask); assert.deepEqual(r.weeks, ['2026-12-20', '2026-12-27']); assert.deepEqual(r.added, [{ week: '2026-12-27', answers: 1 }]); assert.deepEqual(r.questions.b, { answers: 2, words: { bond: 1, vat: 1 } });
});

// ── 서버 ──
const call = async (query, fetching) => {
  const was = [globalThis.fetch, process.env.GENRANK_API_KEY], head = {}; let body; globalThis.fetch = fetching; process.env.GENRANK_API_KEY = 'test'; if (!fetching) delete process.env.GENRANK_API_KEY;
  const res = { setHeader: (k, v) => head[k] = v, end: t => body = t }; await handler({ url: '/api/week/' + query }, res);
  globalThis.fetch = was[0]; if (was[1]) process.env.GENRANK_API_KEY = was[1]; else delete process.env.GENRANK_API_KEY; return { status: res.statusCode, head, body: JSON.parse(body) };
};
const last = data.weeks.at(-1);
test('서버: 새 주가 없으면 한 번만 묻고, 여섯 시간 동안 다시 묻지 않는다', async () => {
  let asked = 0; const r = await call('?field=interior', async () => { asked++; return Response.json(reply(last, '…')); });
  assert.equal(asked, 1); assert.equal(r.body.answers, data.answers); assert.deepEqual(r.body.added, []); assert.match(r.head['Cache-Control'], /s-maxage=21600/);
});
test('서버: 못 받은 까닭을 넘겨준다', async () => {
  assert.equal((await call('')).body.why, 'key');
  const full = await call('', async () => new Response('', { status: 429 })); assert.equal(full.body.why, 'limit'); assert.match(full.head['Cache-Control'], /s-maxage=1800/);   // 일요일에는 한도가 하루 100건이라 다시 두드리지 않는다
  assert.equal((await call('', async () => new Response('', { status: 503 }))).body.why, 'down');
  assert.equal((await call('', async () => { throw new DOMException('', 'TimeoutError'); })).body.why, 'slow');
  assert.equal((await call('?field=x', async () => Response.json({}))).status, 404);
});
test('서버: 여섯 업종을 모두 받고, 재기를 끝낸 질문(404)은 빼고 센다', async () => {
  for (const id of ['moving', 'gym', 'pilates', 'postpartum', 'funeral']) {
    const base = JSON.parse(fs.readFileSync(new URL(`../data/${id}.json`, import.meta.url))); let first = true;
    const r = await call('?field=' + id, async () => { if (first) { first = false; return new Response('', { status: 404 }); } return Response.json(reply(base.weeks.at(-1), '…')); });
    assert.equal(r.status, 200, id); assert.equal(r.body.answers, base.answers, id); assert.deepEqual(r.body.added, [], id);
  }
});
test('서버: 답 원문을 내보내지 않는다', async () => {
  const next = new Date(Date.parse(last) + 7 * 864e5).toISOString().slice(0, 10), secret = '이 업체는 부가세 별도입니다.';
  const r = await call('', async () => Response.json(reply(next, secret))); assert.equal(r.body.added[0].answers, interior.slugs.length); assert.ok(!JSON.stringify(r.body).includes('부가세 별도'));
});

// ── 화면에 적는 말 ──
const told = async (answer, onLine = true) => {
  const was = globalThis.fetch, said = [], put = []; Object.defineProperty(globalThis, 'navigator', { value: { onLine }, configurable: true }); globalThis.fetch = answer;
  await fresh({ id: 'interior', weeks: ['2026-12-13', '2026-12-20'] }, { say: (text, again) => said.push([text, !!again]), apply: r => put.push(r) }); globalThis.fetch = was; return { said, last: said.at(-1), put };
};
const ok = body => async () => Response.json({ checked: '2026-12-28T00:00:00Z', added: [], ...body });
test('화면: 묻는 중, 새 주, 빈 주, 한도, 오류, 끊김을 모두 다르게 적는다', async () => {
  const seen = [await told(ok({})), await told(ok({ added: [{ week: '2026-12-27', answers: 48 }] })), await told(ok({ added: [{ week: '2026-12-27', answers: 0 }] })), await told(ok({ why: 'limit' })), await told(async () => { throw new TypeError('끊김'); }), await told(ok({}), false)];
  assert.match(seen[0].said[0][0], /묻는 중/); assert.match(seen[1].last[0], /12월 27일 측정 48편을 더해/); assert.equal(seen[1].put.length, 1); assert.match(seen[2].last[0], /비어 있습니다/);
  assert.match(seen[3].last[0], /횟수를 다 썼습니다/); assert.deepEqual([/답하지 않아/.test(seen[4].last[0]), seen[4].last[1]], [true, true]); assert.match(seen[5].last[0], /인터넷이 끊겨/);
  assert.equal(new Set(seen.map(s => s.last[0])).size, seen.length);
});
test('화면: 대답이 늦으면 기다리는 동안 늦는다고 적는다', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); let give; const going = told(() => new Promise(r => give = r)); await Promise.resolve(); t.mock.timers.tick(4000); give(Response.json({ checked: '2026-12-28T00:00:00Z', added: [] }));
  assert.ok((await going).said.some(([text]) => /늦습니다/.test(text)));
});
