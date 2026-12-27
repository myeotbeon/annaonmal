// 새로 잰 주를 더해 다시 세기: 셈(count.mjs), 서버(api/week.mjs), 화면에 적는 말(fresh.js)
import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { answersOf, recount, rowsOf, table } from '../scripts/lib/count.mjs';
import { count } from '../src/count.js';
import { aiSlug } from '../src/ko.js';
import { sentences, fee, asksBack } from '../scripts/lib/text.mjs';
import handler from '../api/week.mjs';
import { fresh } from '../src/fresh.js';
import interior from '../content/interior.mjs';
import data from '../data/interior.json' with { type: 'json' };

// ── 셈: 말 둘, 질문 둘, 저장해 둔 두 주 ──
const field = { slugs: ['a', 'b'], words: [{ id: 'bond', ai: [/보증보험/] }, { id: 'vat', ai: [/부가세/] }] };
const base = {
  weeks: ['2026-12-13', '2026-12-20'], questions: [{ slug: 'a' }, { slug: 'b' }], cells: { '2026-12-13': [2, 1], '2026-12-20': [1, 1] }, ais: ['AI', 'B 2.0'], by: [0, 1, 0, 0, 1],
  words: { bond: { marks: [0, 4] }, vat: { marks: [2] } }   // 답 번호 0,1은 13일 a, 2는 13일 b, 3은 20일 a, 4는 20일 b. 1과 4는 B 2.0의 답
};
const reply = (week, ...texts) => ({ week_start: week, question: { text: '업체 추천해 줘' }, models: [{ model_id: 'm', name: 'AI' }], responses: texts.map(t => ({ model_id: 'm', response_text: t, entities: [] })) });
const server = (newest, table) => async (slug, week = newest) => table[week]?.[slug] ?? reply(week);

test('답 번호로 측정 주와 질문과 AI를 되찾는다', () => {
  assert.deepEqual(rowsOf(base).map(r => `${r.week.slice(-2)}${r.slug} ${r.ai}:${r.said}`), ['13a AI:bond', '13a B 2.0:', '13b AI:vat', '20a AI:', '20b B 2.0:bond']);
});
test('질문과 AI를 고르면 그 답만 세고, 재지 않은 것을 고르면 0편이다', () => {
  const t = table(rowsOf(base), ['bond', 'vat']); assert.deepEqual(t.ais, ['ai', 'b-2-0']);
  assert.deepEqual(count(t), { answers: 5, words: { bond: 2, vat: 1 } }); assert.deepEqual(count(t, 'a'), { answers: 3, words: { bond: 1, vat: 0 } });
  assert.deepEqual(count(t, '', 'b-2-0'), { answers: 2, words: { bond: 1, vat: 0 } }); assert.deepEqual(count(t, 'a', 'b-2-0'), { answers: 1, words: { bond: 0, vat: 0 } });
  assert.equal(count(t, 'x').answers, 0); assert.equal(count(t, 'a', 'x').answers, 0);
});
test('실제 자료에서도 줄로 풀어 센 값이 같다', () => {
  const t = table(rowsOf(data), interior.words.map(w => w.id)), all = count(t); assert.equal(all.answers, data.answers);
  for (const ai of data.ais) assert.equal(count(t, '', aiSlug(ai)).answers, data.byAI[ai], ai);
  for (const w of interior.words) { assert.equal(all.words[w.id], data.words[w.id].n, w.id); for (const q of data.questions) assert.equal(count(t, q.slug).words[w.id], data.words[w.id].questions[q.slug] || 0); }
});
test('짧은 항목도 문장으로 세고, 위약금이 얼마인지 말한 문장만 가린다', () => {
  assert.deepEqual(sentences('**계약 전 확인**\n- 환불 조건\n- 추가 비용\n\n가격이 쌉니다.'), ['계약 전 확인', '환불 조건', '추가 비용', '가격이 쌉니다']);
  for (const t of ['위약금은 총금액의 10%예요', '업체가 취소하면 위약금으로 계약금의 두 배를 줍니다', '위약금 10분의 1을 뺍니다']) assert.ok(fee(t), t);
  for (const t of ['중도 해지 시 위약금 규정 확인 필요', '월 3만 원대라 해도 환불 위약금이 큽니다', '이용료는 30% 소득공제가 됩니다']) assert.ok(!fee(t), t);
});
test('답 끝에 붙은 출처 줄은 세지 않고, 글 속의 링크는 글자만 남긴다', () => {
  assert.deepEqual(sentences('계약 전에 확인하세요.\n\n[1] [중도퇴소 후기](https://blog.naver.com/a/1)\n- [바른필라테스 강남점](https://map.naver.com/p/2)'), ['계약 전에 확인하세요']);
  assert.deepEqual(sentences('양도 조건을 보세요.\n\n### References\n\n[0] [회원권 환불 후기](https://a.kr) — 위약금 10%를 냈어요.\n[1] [헬스장](https://b.kr)'), ['양도 조건을 보세요']);
  assert.deepEqual(sentences('[한국소비자원](https://www.kca.go.kr)은 환불 규정을 확인하라고 합니다'), ['한국소비자원은 환불 규정을 확인하라고 합니다']);
  assert.deepEqual(sentences('[한샘](https://a.kr)과 [LX](https://b.kr)'), ['한샘과 LX']);
});
test('지역만 되묻고 끝난 답은 빼고, 짧아도 조언이나 값이 든 답은 센다', () => {
  for (const t of ['어느 지역에서 찾으세요? **시·구**를 알려주시면 그 근처 업체를 추려 드릴게요.', '어느 지역에서 업체를 찾으시나요? 지역을 알려주시면 찾아볼게요.\n\nAI 답변으로 정확하지 않은 정보가 포함될 수 있어요.', '어느 시·도나 구에서 찾으세요? 예산도 알려주시면 좋아요.']) assert.ok(asksBack(t), t);
  for (const t of ['지역을 알려주시면 추려볼게요. 계약서에 하자 보수 조건이 적혀 있는지 확인하세요.', '어느 지역에서 찾으세요? 일반실 2주 요금 중앙값은 340만 원이에요.', '한샘과 LX를 비교해 보세요.']) assert.ok(!asksBack(t), t);
  assert.deepEqual(answersOf(reply('2026-12-20', '어느 지역에서 찾으세요? 알려주시면 추려볼게요.', '하자보증보험을 확인하세요.', ''), '2026-12-20', 'a').map(a => a.text), ['하자보증보험을 확인하세요.']);
});
test('새 주가 없으면 저장해 둔 값 그대로다', async () => {
  const r = await recount(field, base, server('2026-12-20', {}));
  assert.deepEqual([r.weeks, r.answers, r.words, r.added], [base.weeks, 5, { bond: 2, vat: 1 }, []]);
});
test('새 주를 더하고 가장 오래된 주를 뺀다', async () => {
  const r = await recount(field, base, server('2026-12-27', { '2026-12-27': { a: reply('2026-12-27', '하자이행보증보험 증권을 받으세요.', '부가세가 들어 있는지 확인하세요.'), b: reply('2026-12-27', '시공 사례를 보고 고르세요.') } }));
  assert.deepEqual(r.weeks, ['2026-12-20', '2026-12-27']); assert.equal(r.answers, 5); assert.deepEqual(r.words, { bond: 2, vat: 1 });
  assert.deepEqual(count(r, 'a'), { answers: 3, words: { bond: 1, vat: 1 } }); assert.deepEqual(count(r, '', 'ai'), { answers: 4, words: { bond: 1, vat: 1 } }); assert.deepEqual(r.added, [{ week: '2026-12-27', answers: 3 }]);
});
test('새 주의 답이 아직 비었으면 셈에 넣지 않고, 비었다고 알려 준다', async () => {
  const r = await recount(field, base, server('2026-12-27', {}));
  assert.deepEqual([r.weeks, r.answers, r.added], [base.weeks, 5, [{ week: '2026-12-27', answers: 0 }]]);
});

test('재기를 끝낸 질문은 건너뛰고, 아직 재는 질문으로 가장 최근 주를 안다', async () => {
  const ask = async (slug, week = '2026-12-27') => slug === 'a' ? null : week === '2026-12-27' ? reply(week, '부가세가 들어 있는지 확인하세요.') : reply(week);
  const r = await recount(field, base, ask); assert.deepEqual(r.weeks, ['2026-12-20', '2026-12-27']); assert.deepEqual(r.added, [{ week: '2026-12-27', answers: 1 }]); assert.deepEqual(count(r, 'b'), { answers: 2, words: { bond: 1, vat: 1 } });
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
