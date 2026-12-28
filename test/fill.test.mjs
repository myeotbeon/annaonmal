// 계약서 문장의 빈칸 채우기: 여섯 업종의 문장 전부를 읽고, 채우고, 조사를 맞춘다
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parts, gaps, slots, compose, fill, sentence, empty, over, excess, brief, implied, money, total, rate } from '../src/fill.js';
const all = [], writes = []; for (const f of fs.readdirSync(new URL('../content/', import.meta.url))) for (const w of (await import(`../content/${f}`)).default.words) { all.push([`${f} ${w.word}`, w.write.text]); writes.push([`${f} ${w.id}`, w.write]); }
const at = name => writes.find(([n]) => n === name)[1];
const VALUE = { num: '10', money: '3000000', date: '2027-01-15', when: '2027-01-15T14:00', text: '김 실장' };
/** 고르는 칸은 turn번째 갈래로, 나머지는 그럴듯한 값으로 모두 채운다 */
const whole = (s, turn) => { const v = {}; for (let more = true; more;) { more = false; for (const g of gaps(s, v)) if (v[g.i] == null) { more = true; v[g.i] = g.kind === 'pick' ? g.options[Math.min(turn, g.options.length - 1)].name : VALUE[g.kind]; } } return v; };
test('아무것도 안 적으면 문장이 한 글자도 바뀌지 않는다', () => { for (const [name, s] of all) assert.equal(fill(s), s, name); });
test('괄호 빈칸과 고르는 칸을 하나도 놓치지 않고, 모두 채우면 빈칸이 남지 않는다', () => {
  for (const [name, s] of all) for (const turn of [0, 1]) { const v = whole(s, turn), out = fill(s, v); assert.equal(empty(s, v), 0, name); assert.doesNotMatch(out, /\(\s*\)| \/ |\S\(가\)|\(를\)|undefined|NaN/, `${name}: ${out}`); }
  const count = all.map(([, s]) => parts(s).filter(p => typeof p !== 'string').length); assert.ok(count.filter(Boolean).length > 60 && Math.max(...count) < 7);
});
test('한 칸만 적으면 그 칸만 바뀐다', () => { const s = '계약금 (      )원은 계약한 날, 잔금 (      )원은 완공을 확인한 날 낸다.'; assert.equal(fill(s, { 0: '1200000' }), '계약금 1,200,000원은 계약한 날, 잔금 (      )원은 완공을 확인한 날 낸다.'); assert.equal(empty(s, { 0: '1200000' }), 1); });
test('조사를 앞말의 받침에 맞춘다', () => {
  const who = v => fill('포장은 (업체 / 고객)이, 정리는 (업체 / 고객)이 맡는다.', v); assert.equal(who({ 0: '업체', 1: '고객' }), '포장은 업체가, 정리는 고객이 맡는다.');
  const s = '(          )을(를) (          )으로 바꾸면 (          )이(가) 알린다.'; assert.equal(fill(s, { 0: '벽지', 1: '타일', 2: '김 실장' }), '벽지를 타일로 바꾸면 김 실장이 알린다.'); assert.equal(fill(s, { 0: '3', 1: '6', 2: '2' }), '3을 6으로 바꾸면 2가 알린다.'); assert.equal(fill(s, { 0: 'LX', 1: 'KCC', 2: 'AS' }), 'LX을(를) KCC으로 바꾸면 AS이(가) 알린다.');
});
test('값을 계약서 꼴로 다듬는다: 쉼표, 겹친 단위, 날짜와 시각', () => {
  assert.equal(fill('비용은 (   )원이다.', { 0: '3500000원' }), '비용은 3,500,000원이다.'); assert.equal(fill('비용은 (   )원이다.', { 0: '300만' }), '비용은 300만원이다.'); assert.equal(fill('비용은 (   )원이다.', { 0: '3,500,000' }), '비용은 3,500,000원이다.');
  assert.equal(fill('착공일은 (    )년 (  )월 (  )일이다.', { 0: '2027-01-05' }), '착공일은 2027년 1월 5일이다.'); assert.equal(fill('발인은 (  )월 (  )일 (  )시다.', { 0: '2027-01-05T07:30' }), '발인은 1월 5일 7시 30분다.');
});
test('표준계약서의 한도를 지키면 괄호를 빼고, 넘으면 화면에는 남겨 알리고 업체에 보낼 글에서는 뺀다', () => {
  const seen = (s, v) => compose(s, v).map(p => typeof p === 'string' ? p : p.shown).join('');
  const s = '위약금은 총 공사금액의 (   )%(10% 이하)로 한다.', [g] = gaps(s); assert.equal(fill(s, { 0: '10' }), '위약금은 총 공사금액의 10%로 한다.'); assert.equal(over(g, '10'), null); assert.deepEqual(over(g, '20'), { n: 10, how: '이하' }); assert.match(seen(s, { 0: '20' }), /20%\(10% 이하\)로/); assert.match(fill(s, { 0: '20' }), /의 20%로 한다/);
  const w = '창호는 (   )년(2년 이상, 유리는 1년 이상) 안에 고친다.'; assert.equal(fill(w, { 0: '3' }), '창호는 3년(유리는 1년 이상) 안에 고친다.'); assert.deepEqual(over(gaps(w)[0], '1'), { n: 2, how: '이상' });
});
test('칸의 단위와 다른 말로 적으면 단위를 겹쳐 붙이지 않는다', () => {   // ‘6개월년’, ‘한 달일’, ‘두 번회’, ‘무료원’
  const years = at('interior.mjs warranty'), v = { 0: '6개월', 1: '1년 6개월', 2: '3년' }, s = fill(years.text, v); assert.match(s, /실내건축은 6개월, 창호는 1년 6개월\(유리는 1년\), 방수는 3년 안에/); assert.doesNotMatch(s, /개월년|년년/); assert.match(brief(years, v), /6개월/); assert.doesNotMatch(brief(years, v), /개월년/);
  assert.deepEqual(slots(years.text).filter(g => g.limit).map(g => !!over(g, '6개월')), [true, true, true]); assert.deepEqual(slots(years.text).filter(g => g.limit).map(g => !!over(g, '1년 6개월')), [false, true, true]); assert.deepEqual(slots(years.text).filter(g => g.limit).map(g => !!over(g, '24개월')), [false, false, true]);
  const odd = { 일: ['한 달', '보름', '2주', '바로'], 회: ['두 번', '3번'], 원: ['무료', '협의'], 시간: ['30분', '2시간 30분', '반나절'], '%': ['10프로', '절반'], 명: ['두 분'], 인분: ['50그릇'], km: ['10키로'], 박: ['2주'] }, plain = { 일: '30', 회: '3', 원: '30만', 시간: '두', '%': '십', 명: '세', 인분: '50', km: '10', 박: '13' };
  for (const [name, x] of writes) for (const g of slots(x.text)) for (const say of odd[g.unit] || []) { const own = parts(x.text).find(p => p.kind === 'pick' && p.options.some(o => o.own.some(y => y.i === g.i))), base = own ? { [own.i]: own.options.find(o => o.own.some(y => y.i === g.i)).name } : {}, out = fill(x.text, { ...base, [g.i]: say }); assert.ok(out.includes(say) && !out.includes(say + g.unit), `${name} ${say} → ${out}`); assert.ok(fill(x.text, { ...base, [g.i]: plain[g.unit] }).includes(plain[g.unit] + g.unit), `${name} ${plain[g.unit]}${g.unit}`); }
});
test('갈래 안의 빈칸도 채운다', () => {
  const s = '설계비는 (총 공사금액에 포함한다 / 따로 (      )원을 낸다).', b = '따로 (      )원을 낸다'; assert.equal(gaps(s).length, 1); assert.equal(gaps(s, { 0: b }).length, 2); assert.equal(fill(s, { 0: b, 1: '800000' }), '설계비는 따로 800,000원을 낸다.'); assert.equal(fill(s, { 0: b }), '설계비는 따로 (      )원을 낸다.'); assert.equal(brief({ text: s }, { 0: b, 1: '800000' }), '따로 80만 원을 낸다');
  const m = '하도급은 (없음 /            )이며, 따로 알린다.'; assert.equal(fill(m, { 0: '없음' }), '하도급은 없음이며, 따로 알린다.'); assert.equal(fill(m, { 0: '직접 쓰기', 1: '타일' }), '하도급은 타일이며, 따로 알린다.');
});
test('낱말에 바로 붙은 빈칸은 괄호를 남긴다', () => assert.equal(fill('깨지기 쉬운 짐(            )을 적는다.', { 0: '화분' }), '깨지기 쉬운 짐(화분)을 적는다.'));
test('칸 이름, 좋은 답, 날짜, 한도, 더할 칸이 모두 있는 칸을 가리키고, 되물을 말은 묻는 말이다', () => {
  for (const [name, w] of writes) {
    const all = slots(w.text), kind = i => all.find(g => g.i === +i)?.kind; if (w.names) assert.ok(w.names.length <= all.length && w.names.length > 0, name);
    for (const i in w.yes || {}) { assert.equal(kind(i), 'pick', name); assert.ok(all.find(g => g.i === +i).options[w.yes[i]], name); }
    for (const i in w.dates || {}) assert.match(kind(i), /^(date|when)$/, name); if (w.cap) for (const i of [w.cap.i, ...w.cap.of]) assert.equal(kind(i), 'money', name); for (const i in w.tips || {}) assert.equal(kind(i), 'text', name); for (const i in w.law || {}) { assert.ok(all.find(g => g.i === +i).limit, name); assert.match(w.law[i][0], /\?$/, name); }
    for (const i of w.sum || []) assert.equal(kind(i), 'num', name); for (const [, i] of (w.short || '').matchAll(/\{(\d)\}/g)) assert.ok(kind(i), name);
    if (w.then) assert.match(w.then, /\?$/, name); if (w.then || w.later) assert.ok(all.length, name); assert.ok(!(w.then && w.later), `${name}: 나중에 채울 문장에는 그 자리에서 되물을 말이 없다`);
    assert.equal(brief(w), '', name); if (w.yes) assert.equal(brief(w, implied(w)), '', `${name}: 대답만으로 정해진 것은 값으로 보이지 않는다`);
  }
});
test('적은 값만 짧게 읽는다', () => {
  assert.equal(brief(at('interior.mjs warranty'), { 0: '1', 1: '2', 2: '3', 3: '010' }), '실내건축 1년, 창호 2년, 방수 3년'); assert.equal(brief({ text: '차는 (    )톤 (   )대, 인원은 (   )명' }, { 0: '5', 1: '2', 2: '4' }), '5톤 2대, 4명'); assert.equal(brief(at('postpartum.mjs short'), { 0: '6', 1: '7', 2: '3400000' }), '6박 7일, 340만 원');
  assert.equal(brief(at('gym.mjs night'), { 0: '밤 11시', 1: '아침 6시' }), '밤 11시부터, 아침 6시까지'); assert.equal(brief(at('interior.mjs pay'), { 1: '40', 2: '타일 들어오는 날' }), '중도금 40%'); assert.equal(brief(at('interior.mjs survey'), { 0: '실측하지 않고' }), '실측하지 않고 낸 금액');
  assert.equal(brief(at('interior.mjs late'), { 0: '늦은 하루마다 (      )원으로 한다', 2: '100000' }), '하루 10만 원'); assert.equal(brief(at('gym.mjs pause'), { 0: '30', 1: '2' }), '최대 30일, 2번까지');
  // 견주기에서는 이 짧은 글만 보인다. 공짜라는 답이 거절로, 포장을 맡는 쪽이 회사 이름으로 읽히면 안 된다
  for (const f of ['gym', 'pilates']) assert.equal(brief(at(`${f}.mjs trial`), { 0: '무료로 한다' }), '무료로 한다');
  assert.equal(brief(at('moving.mjs scope'), { 0: '업체', 1: '고객' }), '포장은 업체, 정리는 고객'); assert.equal(brief(at('interior.mjs late'), { 0: slots(at('interior.mjs late').text)[0].options[0].name, 1: '3' }), '낸 돈의 연 3%'); assert.equal(brief(at('moving.mjs refuse'), { 0: '어항' }), '어항 싣기로');
});
test('큰 금액은 만 단위로 읽고, 나눠 내는 값은 다 적었을 때만 더한다', () => {
  for (const [v, say] of [['23500000', '2,350만 원'], ['25000', '2만 5,000원'], ['900', '900원'], ['1204000000', '12억 400만 원'], ['3,500,000원', '350만 원'], ['', ''], ['열 개', ''], ['0', '']]) assert.equal(money(v), say);
  assert.equal(total([0, 1, 3], { 0: '10', 1: '40', 3: '50' }), 100); assert.equal(total([0, 1, 3], { 0: '10', 3: '50' }), 0);
});
test('계약금이 한도를 넘었으면 보낼 문장에서 한도를 지켰다는 말을 뺀다', () => {
  const m = at('moving.mjs deposit'), w = at('postpartum.mjs deposit'); assert.match(sentence(m, { 0: '165000', 1: '1650000' }), /합계액 1,650,000원의 10%를 넘지 않는다/); assert.equal(sentence(m, { 0: '500000', 1: '1650000' }), '계약금은 500,000원으로 하고 계약서를 받을 때 지급한다. 운임 등 합계액은 1,650,000원으로 한다.');
  assert.match(sentence(w, { 0: '300000', 1: '2700000' }), /이하/); assert.doesNotMatch(sentence(w, { 0: '900000', 1: '2100000' }), /10%/); assert.equal(sentence(m, {}), m.text);
  for (const [name, x] of writes) if (x.cap) assert.deepEqual(gaps(x.cap.plain).map(g => [g.i, g.kind]), gaps(x.text).map(g => [g.i, g.kind]), name);   // 두 꼴의 빈칸 차례가 같아야 적은 값이 제자리에 들어간다
});
test('좋은 답을 들으면 그 답이 정하는 칸을 고른다', () => { const w = at('interior.mjs survey'); assert.deepEqual(implied(w), { 0: '실측하고' }); assert.match(fill(w.text, implied(w)), /현장을 실측하고 낸/); assert.deepEqual(implied(at('interior.mjs cancel')), {}); });
test('계약금은 나머지와 더해 몇 %인지 셈한다', () => {
  const w = at('postpartum.mjs deposit'); assert.deepEqual(excess(w, { 0: '300000', 1: '2700000' }), []); assert.deepEqual(excess(w, { 0: '400,000', 1: '3,400,000' }), [{ i: 0, n: '10%', how: '이하', now: '10.5%' }]); assert.deepEqual(excess(w, { 0: '900000' }), []);
  assert.deepEqual(excess(at('interior.mjs cancel'), { 0: '20' }), [{ i: 0, n: '10%', how: '이하' }]);
  const m = at('moving.mjs deposit'); assert.deepEqual(excess(m, { 0: '165000', 1: '1650000' }), []); assert.equal(excess(m, { 0: '200000', 1: '1650000' })[0].now, '12.1%');
  assert.equal(excess(m, { 0: '20만', 1: '165만 원' })[0].now, '12.1%'); assert.deepEqual(excess(m, { 0: '0', 1: '1650000' }), []); assert.deepEqual(excess(w, { 0: '300000', 1: '모름' }), []); assert.equal(excess(w, { 0: '3000000', 1: '0' })[0].now, '100%');
});
test('수가 아닌 말로 끝나면 단위를 붙이지 않는다', () => {   // ‘무제한’의 한, ‘인천’의 천, ‘2인 1조’의 조는 수가 아니다
  assert.match(sentence(at('interior.mjs warranty'), { 0: '무제한', 1: '무기한', 2: '영구' }), /실내건축은 무제한, 창호는 무기한\(유리는 1년\), 방수는 영구 안에/); assert.match(sentence(at('gym.mjs pause'), { 0: '무제한', 1: '무제한' }), /기한은 무제한이며, 무제한까지 나누어/);
  const crew = { text: '차는 (    )톤, 인원은 (   )명으로 한다. 보호자는 (   )명까지, 거리는 (    )km까지, 예약은 (   )시까지' }, say = (i, v) => fill(crew.text, { [i]: v });
  assert.match(say(1, '2인 1조'), /인원은 2인 1조로 한다/); assert.match(say(1, '서너'), /인원은 서너명으로/); assert.match(say(1, '쉰'), /인원은 쉰명으로/); assert.match(say(1, '열두'), /인원은 열두명으로/); assert.match(say(2, '남편만'), /보호자는 남편만까지/); assert.match(say(3, '인천'), /거리는 인천까지/); assert.match(say(3, '3백'), /거리는 3백km까지/); assert.match(say(4, '19:30'), /예약은 19:30까지/); assert.match(say(4, '정오'), /예약은 정오까지/);
});
test('말로 적은 기간과 비율도 한도와 견준다', () => {
  const w = at('interior.mjs warranty'), c = at('interior.mjs cancel'), i = (x, v) => excess(x, v).map(e => e.i);
  for (const v of ['반년', '반 년 정도', '약 6개월', '0.5', '6개월~1년', '10개월', '300일']) assert.deepEqual(i(w, { 0: v }), [0], v); for (const v of ['1', '일년', '약 1년', '1년 6개월', '12개월', '1~2', '무제한', '평생']) assert.deepEqual(i(w, { 0: v }), [], v);
  for (const v of ['20', '약 20%', '10~20', '20프로', '10%에서 20%']) assert.deepEqual(i(c, { 0: v }), [0], v); for (const v of ['10', '10%', '약 5%', '300만원', '계약금의 20%', '없음']) assert.deepEqual(i(c, { 0: v }), [], v);
  assert.deepEqual(['10%', '약 40', '10~20', '50만원', ''].map(rate), [10, 40, NaN, NaN, NaN]);
});
test('계약금을 비율이나 말로 적어도 한도를 지켰다고 적지 않는다', () => {
  const m = at('moving.mjs deposit'), w = at('postpartum.mjs deposit'), now = (x, v) => excess(x, v)[0]?.now;
  assert.equal(now(m, { 0: '20%', 1: '1500000' }), '20%'); assert.equal(now(m, { 0: '3백만원', 1: '1500만원' }), '20%'); assert.equal(now(m, { 0: '약 30만', 1: '150만' }), '20%'); assert.equal(now(w, { 0: '1백만', 1: '2백만' }), '33.3%'); assert.equal(now(m, { 0: '10%', 1: '1500000' }), undefined); assert.equal(now(m, { 0: '15만', 1: '150만' }), undefined);
  assert.equal(sentence(m, { 0: '20%', 1: '1500000' }), '계약금은 20%로 하고 계약서를 받을 때 지급한다. 운임 등 합계액은 1,500,000원으로 한다.'); assert.equal(total([0, 1], { 0: '3백만원', 1: '1억 2천만 원' }), 123000000);
});
test('금액과 햇수에 말을 덧붙여도 한도와 견준다', () => {   // 컴퓨터로 치거나 받은 글에서 옮기면 ‘20만원(현금)’처럼 적는다
  const m = at('moving.mjs deposit'), w = at('interior.mjs warranty');
  for (const v of ['20만원(현금)', '한 20만원', '대략 20만', '₩200,000', '총 20만원']) { assert.equal(excess(m, { 0: v, 1: '100만원(부가세 포함)' })[0]?.now, '20%', v); assert.doesNotMatch(sentence(m, { 0: v, 1: '1000000' }), /10%를 넘지 않는다/, v); }
  assert.equal(excess(m, { 0: '100001', 1: '1000000' })[0].now, '10.1%', '아주 조금 넘어도 10%라고 적지 않는다'); assert.deepEqual(excess(m, { 0: '100000', 1: '1000000' }), []);
  for (const v of ['2년(유리 1년)', '2년, 유리는 1년']) assert.deepEqual(excess(w, { 1: v }), [], v); assert.deepEqual(excess(w, { 1: '1년(유리 1년)' }).map(e => e.i), [1]);
});
test('칸 앞뒤의 말까지 적으면 겹치지 않게 뺀다', () => {
  const s = '근무는 밤 (    )시부터 아침 (    )시까지, 취소는 수업 시작 (        ) 전까지, 비용은 하루 (      )원이며 (   )일 안에 낸다.', say = (i, v) => fill(s, { [i]: v });
  assert.match(say(0, '밤 10시'), /근무는 밤 10시부터/); assert.match(say(1, '아침 6시'), /아침 6시까지/); assert.match(say(2, '24시간 전'), /시작 24시간 전까지/); assert.match(say(2, '하루'), /시작 하루 전까지/); assert.match(say(3, '하루 5만원'), /비용은 하루 5만원이며/); assert.match(say(4, '3일 이내'), /3일 안에 낸다/);
});
test('조사는 %와 끝 괄호를 지나 앞말에 맞춘다', () => { for (const [v, end] of [['이용료의 10%', '로'], ['생화(국화)', '로'], ['조화(플라스틱)', '로'], ['꽃 30송이 (흰 국화)', '로'], ['3단', '으로'], ['LX', '으로']]) assert.equal(fill('값은 (            )으로 한다.', { 0: v }), `값은 ${v}${end} 한다.`); });
test('아주 긴 글을 붙여 넣어도 멈추지 않는다', () => {
  const m = at('moving.mjs deposit'), w = at('interior.mjs warranty'), t = performance.now();
  for (const v of ['만'.repeat(300) + 'x', '1'.repeat(300) + '원정', '일만'.repeat(150) + '!', '1.'.repeat(150) + 'x']) { sentence(m, { 0: v, 1: v }); sentence(w, { 0: v, 1: v, 2: v }); excess(w, { 0: v }); } assert.ok(performance.now() - t < 1000);
});
test('적어 둔 값의 꼴이 칸과 달라도 멈추지 않는다', () => {   // 문장의 칸 차례가 나중에 바뀌면 옛 기록의 값이 다른 칸에 놓인다. 여기서 멈추면 첫 화면이 뜨지 않는다
  for (const [name, x] of writes) for (const v of ['10', '김 실장', '2027-01-15', '2027-01-15T14:00', '']) { const values = Object.fromEntries(slots(x.text).map(g => [g.i, v])); assert.doesNotThrow(() => { fill(x.text, values); compose(x.text, values, true); brief(x, values); sentence(x, values); excess(x, values); empty(x.text, values); }, `${name} ${v}`); }
});
