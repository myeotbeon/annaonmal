import test from 'node:test';
import assert from 'node:assert/strict';
import interior from '../content/interior.mjs';
import { compile, scan, jamo } from '../src/ear/match.js';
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
test('빈 글', () => assert.deepEqual(scan('', rules), []));
