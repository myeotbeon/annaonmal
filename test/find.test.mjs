import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { finder } from '../src/ear/find.js';
const ROOT = path.resolve(import.meta.dirname, '..');
for (const id of fs.readdirSync(path.join(ROOT, 'src/ear/sense')).map(f => f.replace('.json', ''))) {
  const field = (await import(`../content/${id}.mjs`)).default, table = JSON.parse(fs.readFileSync(path.join(ROOT, `src/ear/sense/${id}.json`)));
  test(`${field.name}: 점수표의 말과 말 목록이 같다`, () => assert.deepEqual([...table.ids].sort(), field.words.map(w => w.id).sort()));
  test(`${field.name}: 물을 말을 그대로 들려주면 그 말을 알아챈다`, () => { for (const w of field.words) assert.ok(finder(field.words, table)(w.ask).some(h => h.id === w.id), w.ask); });
  test(`${field.name}: 점수표를 못 받아도 낱말로 찾는다`, () => assert.ok(field.words.filter(w => finder(field.words)(w.ask).some(h => h.id === w.id)).length >= field.words.length * .6));
}
const field = (await import('../content/interior.mjs')).default, table = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ear/sense/interior.json')));
test('풀어서 한 말도 알아챈다', () => { const look = finder(field.words, table); assert.ok(look('뜯어낸 거 갖다 버리는 값은 누가 냅니까?').some(h => h.id === 'demolish')); });
test('낱말만 스친 잡담은 지우지 않는다', () => { for (const t of ['삼계탕으로 보양 좀 하셔야겠어요.', '집 살 때 잔금 치르느라 은행을 세 번 갔어요.', '사진 찍어 가도 돼요?', '남편이 그렇게 하자고 했어요.']) assert.deepEqual(finder(field.words, table)(t).filter(h => h.sure), [], t); });
test('붙여 넣은 견적서에서 낱말을 그대로 찾는다', () => {
  const got = finder(field.words, table, true)('총 공사비 2,350만원 (부가세 별도)\n철거 및 폐기물 처리 포함\n공사기간 12일\n계약금 30% 착공시 40% 완료후 30%\nAS 1년').filter(h => h.sure).map(h => h.id);
  for (const id of ['vat', 'demolish', 'period', 'pay', 'warranty']) assert.ok(got.includes(id), id);
});
test('아이폰 사파리에서도 열리게 듣기 메모리를 192MB까지만 잡는다', () => {
  const mjs = fs.readFileSync(path.join(ROOT, 'vendor/ort-192mb.mjs'), 'utf8'), worker = fs.readFileSync(path.join(ROOT, 'src/ear/worker.js'), 'utf8');
  assert.match(mjs, /for\(let p of\[3072,2560,2240\]\)try\{return new WebAssembly\.Memory\(\{initial:256,maximum:p,shared:!0\}\)/); assert.doesNotMatch(mjs, /maximum:65536/); assert.match(worker, /mjs: '\/vendor\/ort-192mb\.mjs'/);
});
// 뒤돌아보기 정규식을 파일에 바로 적으면 iOS 16.3까지는 파일을 읽지도 못해 단추가 모두 죽는다. 말 목록의 규칙은 match.js가 하나씩 열어 보며 건너뛴다
test('아이폰 옛 판에서도 화면 코드가 열린다', () => { for (const f of ['app.js', 'listen.js', 'ko.js', 'fresh.js', 'days.js', 'card.js', 'keep.js', 'ear/find.js', 'ear/match.js', 'ear/sense.js', 'ear/worker.js', 'ear/mic.js']) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /\(\?<[=!]/, f); });
test('글을 토막 내는 법', async () => { const { pieces } = await import('../src/ear/sense.js'); assert.deepEqual(pieces('철거비는 들어 있어요. 폐기물은요? 그건 따로 내셔야 됩니다'), ['철거비는 들어 있어요.', '폐기물은요?', '그건 따로 내셔야 됩니다']); });
