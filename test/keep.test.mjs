// 적어 두기: 상담을 폰에 적고, 다시 읽고, 고치고, 지우고, 업체끼리 견준다
import test from 'node:test';
import assert from 'node:assert/strict';
const shelf = () => { const box = new Map(); return { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)) }; };
globalThis.localStorage = shelf(); globalThis.sessionStorage = shelf();
const keep = await import('../src/keep.js'), field = (await import('../content/interior.mjs')).default;
const words = field.words, by = id => words.find(w => w.id === id), rest = (...said) => words.map(w => w.id).filter(id => !said.includes(id));
const A = { field: 'interior', name: '사거리 2층', said: ['vat', 'cancel', 'late'], told: ['cancel', 'late'], no: [], near: [], left: rest('vat', 'cancel', 'late'), fills: { cancel: { 0: '10' } } };
const B = { field: 'interior', name: '목요일에 간 곳', said: ['vat', 'cancel', 'designfee'], told: [], no: ['cancel'], near: [], left: rest('vat', 'cancel', 'designfee'), fills: { designfee: { 0: '따로 (      )원을 낸다', 1: '900000' } } };
test('적은 상담을 업종마다 다시 읽고, 고치고, 지운다', () => {
  const a = keep.save(A), b = keep.save({ ...B, id: 'b' }); keep.save({ ...A, field: 'gym', id: 'g' }); assert.match(a.date, /^\d{4}-\d\d-\d\d$/); assert.deepEqual(keep.visits('interior').map(v => v.name), ['사거리 2층', '목요일에 간 곳']);
  keep.save({ ...a, fills: { cancel: { 0: '5' } } }); const [again] = keep.visits('interior'); assert.equal(keep.visits('interior').length, 2); assert.equal(again.fills.cancel[0], '5'); assert.equal(again.date, a.date);
  keep.remove(b.id); assert.deepEqual(keep.visits('interior').map(v => v.name), ['사거리 2층']); assert.equal(keep.visits('gym').length, 1);
});
test('두 곳을 견주어 대답이 다른 말, 어디서도 안 나온 말, 한쪽에서만 들은 말을 고른다', () => {
  const { never, apart, same, owed } = keep.compare(words, [A, B]), ids = list => list.map(w => w.id).sort(); assert.equal(never.length, words.length - 4); assert.ok(!never.some(w => ['vat', 'cancel', 'late', 'designfee'].includes(w.id)));
  assert.deepEqual(apart.map(x => [x.w.id, x.says]), [['cancel', ['위약금 10%', '안 된대요']]]); assert.deepEqual(same, []); assert.deepEqual(owed.map(ids), [['designfee'], ['late']]);   // 부가세는 두 곳 모두에서 말만 나오고 답은 못 들었다. 견줄 것이 없다
  assert.equal(keep.stood(B, by('designfee')), '따로 90만 원'); assert.equal(keep.stood(A, by('designfee')), ''); assert.equal(keep.stood({ ...A, fills: { designfee: { 0: '총 공사금액에 포함한다' } } }, by('designfee')), '');   // 안 나온 말의 문장에 내가 미리 적어 둔 값은 업체의 대답이 아니다
  assert.equal(keep.stood(A, by('late')), '약속받았어요'); assert.equal(keep.stood(A, by('vat')), ''); assert.equal(keep.stood(B, { ...by('cancel'), reply: ['못 돌려받는대요', '약속받았어요'] }), '못 돌려받는대요');
});
test('대답이 모두 같으면 같은 말로 묶고, 셋 가운데 한 곳만 못 들었으면 그 곳에만 물어볼 말로 남긴다', () => {
  const C = { ...A, id: 'c', name: '셋째' }, both = keep.compare(words, [A, C]); assert.deepEqual(both.apart, []); assert.deepEqual(both.same.map(w => w.id).sort(), ['cancel', 'late']);
  const three = keep.compare(words, [A, C, { ...B, no: [] }]); assert.deepEqual(three.same, []); assert.deepEqual(three.owed.map(list => list.length), [1, 1, 2]);
  assert.deepEqual(keep.compare(words, [A]), { never: words.filter(w => A.left.includes(w.id)), apart: [], same: [], owed: [[]] }); assert.deepEqual(keep.compare(words, []), { never: [], apart: [], same: [], owed: [] });
});
test('어느 업종에 가장 나중에 적었는지 안다', () => { keep.save({ ...A, field: 'pilates', id: 'p' }); assert.deepEqual(keep.last(), { field: 'pilates', n: 1 }); keep.remove('p'); });
test('내 몸 이야기를 적은 칸은 업체의 대답으로 보이지 않는다', async () => { for (const f of ['interior', 'moving', 'gym', 'pilates', 'postpartum', 'funeral']) for (const w of (await import(`../content/${f}.mjs`)).default.words) if (w.write.own) assert.equal(keep.worth({ fills: { [w.id]: { 0: '허리', 1: '무릎' } } }, w), '', w.word); });
test('옛 판이 적어 둔 상담(적은 값이 없음)도 견준다', () => { const { fills, no, told, ...old } = A; assert.doesNotThrow(() => keep.compare(words, [old, B])); assert.equal(keep.stood(old, by('cancel')), ''); });
test('방금 끝난 상담과 고른 날짜를 업종마다 따로 둔다', () => { keep.setJust('interior', { how: '끝', fills: [['cancel', { 0: '10' }]] }); keep.setJust('gym', { how: '끝' }); assert.equal(keep.just('interior').fills[0][1][0], '10'); keep.setDates('interior', { start: '2027-02-01' }); assert.deepEqual(keep.dates('interior'), { start: '2027-02-01' }); assert.deepEqual(keep.dates('moving'), {}); });
test('다른 탭이 고쳤는지는 그 업종의 상담과 날짜만으로 안다', () => {
  const one = keep.raw('interior'); keep.save({ ...A, field: 'gym', id: 'g9' }); keep.setDates('gym', { sign: '2027-01-05' }); keep.setJust('interior', { how: '끝' }); assert.equal(keep.raw('interior'), one);
  const kept = keep.save({ ...A }); assert.notEqual(keep.raw('interior'), one); keep.remove(kept.id); assert.equal(keep.raw('interior'), one); keep.setDates('interior', { start: '2027-01-05' }); assert.notEqual(keep.raw('interior'), one); keep.setDates('interior', {}); keep.remove('g9');
});
test('저장을 막아 둔 브라우저에서도 멈추지 않는다', () => {
  const shut = { getItem() { throw new Error('막힘'); }, setItem() { throw new Error('막힘'); } }; globalThis.localStorage = shut; globalThis.sessionStorage = shut;
  assert.equal(keep.save(A), null); assert.deepEqual(keep.visits('interior'), []); assert.equal(keep.just('interior'), null); assert.doesNotThrow(() => keep.setJust('interior', {})); assert.equal(keep.setDates('interior', {}), false);
});
