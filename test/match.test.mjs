import test from 'node:test';
import assert from 'node:assert/strict';
import interior from '../content/interior.mjs';
import { compile, scan, jamo, sound } from '../src/ear/match.js';
import { again, asks, near, wanted } from '../src/ear/again.js';
const rules = compile(interior.words), ids = t => scan(t, rules).map(x => x.id).sort();
test('자모로 풀기', () => assert.equal(jamo('각나'), 'ㄱㅏㄱㄴㅏ'));
test('나온 말을 찾는다', () => {
  assert.deepEqual(ids('공사가 늦어지면 하루에 얼마씩 보상해 주세요?'), ['late']);
  assert.ok(ids('철거해 봤는데 배관이 삭아 있으면 추가 비용이 나올 수 있어요.').includes('extra'));
  assert.ok(ids('계약금은 십 퍼센트고, 중도금 사십, 잔금은 끝나고 주시면 됩니다.').includes('pay'));
});
test('띄어쓰기와 받아쓰기 실수를 견딘다', () => {
  assert.ok(ids('하자 이행 보증 보험 증권 끊어 드립니다').includes('bond'));
  assert.ok(ids('표준 계약소로 써요').includes('stdform'));
});
test('다른 말을 잘못 지우지 않는다', () => {
  assert.deepEqual(ids('안녕하세요 욕실이랑 주방 고치려고 왔어요'), []);
  assert.ok(!ids('그럼 그렇게 하자고 했어요').includes('warranty'));
});
test('소리가 같으면 같은 말로 본다', () => {
  for (const [a, b] of [['북아세', '부가세'], ['지경', '직영'], ['덥기', '덮기'], ['계약금애', '계약금에']]) assert.equal(sound(a).seq, sound(b).seq, a);
  const only = compile([{ id: 'vat', say: ['부가세'] }, { id: 'book', say: ['예약'] }]), at = t => scan(t, only).map(h => h.id);
  assert.deepEqual(at('북아세도 들어 있어요?'), ['vat']); assert.deepEqual(at('계약서는 어떤 걸로 써요?'), []);   // ‘계약’에서 첫소리를 떼면 ‘예약’처럼 들리지만 글자 한가운데라 다른 말이다
});
let asked = 0; const hears = likely => ({ cut: text => [...text], odds: async text => (asked++, { ids: [...text], at: (i, ch) => likely.includes(ch) ? 0 : -9 }) });   // 들린 글자는 그럴듯하고 나머지는 아니라고 답하는 가짜 모델
test('화면의 말과 닮게 적힌 토막만 되묻는다', async () => {
  const words = wanted([{ word: '부가세' }, { word: '보증보험' }, { word: 'PT 없는 날', aloud: '피티 없는 날' }, { word: '환불' }]);
  assert.deepEqual(words.map(w => w.word), ['부가세', '보증보험', '피티 없는 날']);   // 두 글자와 영문은 되묻지 않는다
  assert.deepEqual(near('국가세는요.', words)[0].word, '부가세'); assert.ok(near('처갓집은요?', wanted([{ word: '허가증' }])).some(n => n.from === 0 && n.to === 3)); for (const t of ['부가세는 별도예요.', 'PT 없는 날에도 오세요.', '피티가 없는 날은요?']) assert.deepEqual(near(t, words), [], t); assert.deepEqual(near('내일 비가 온대요.', words), []);
  assert.equal(await again('국가세는요.', words, hears('부가세는요.')), '부가세는요.'); assert.equal(await again('국가세는요.', words, hears('국가세는요.')), '국가세는요.');
  asked = 0; assert.equal(await again('내일 비가 온대요.', words, hears('')), '내일 비가 온대요.'); assert.equal(asked, 0);
  assert.equal(await again('모든 보험과 같이요.', wanted([{ word: '모든 할인' }, { word: '보증보험' }]), hears('보증보험과 같이요.')), '보증보험과 같이요.');
});
test('업종에서 자주 쓰는 낱말도 소리가 맞을 때만 고친다', async () => {
  const words = wanted(asks({ words: [{ word: '중간에 그만두면' }], often: '위약금|정가|보증보험' })); assert.deepEqual(words.map(w => w.word), ['중간에 그만두면', '위약금', '정가', '보증보험']);
  assert.equal(await again('의약품 십 퍼센트 떼고 전가로 빼요.', words, hears('위약금 십 퍼센트 떼고 정가로 빼요.')), '위약금 십 퍼센트 떼고 정가로 빼요.');   // 한 토막에서 두 낱말
  asked = 0; const said = '의약품은 약국에서 전가로 사세요.'; assert.equal(await again(said, words, hears(said)), said); assert.equal(asked, 1);   // 첫 글자부터 아니면 더 묻지 않는다
  const moving = wanted([{ word: '수고비' }, '수거비']); const said2 = '큰 가구는 수거비를 따로 내셔야 돼요.'; assert.equal(await again(said2, moving, hears(said2.replace('수거비', '수고비'))), said2);   // 문장 속에 제대로 적힌 업종 낱말은 닮은 화면의 말로 바꾸지 않는다
  assert.match(await again('표준 낙관은요?', wanted([{ word: '표준약관' }, '약관']), hears('표준 약관은요?')), /^표준 ?약관은요\?$/);   // 낱말 하나를 고쳐 화면의 말이 되어도 된다
});
test('빈 글', () => assert.deepEqual(scan('', rules), []));
