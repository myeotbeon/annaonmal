import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { finder, reader } from '../src/ear/find.js'; import { gist } from '../src/ear/gist.js'; import { josa } from '../src/ko.js';
const ROOT = path.resolve(import.meta.dirname, '..');
for (const id of fs.readdirSync(path.join(ROOT, 'src/ear/sense')).map(f => f.replace('.json', ''))) {
  const field = (await import(`../content/${id}.mjs`)).default, table = JSON.parse(fs.readFileSync(path.join(ROOT, `src/ear/sense/${id}.json`)));
  test(`${field.name}: 점수표의 말과 말 목록이 같다`, () => assert.deepEqual([...table.ids].sort(), field.words.map(w => w.id).sort()));
  test(`${field.name}: 물어볼 말을 그대로 들려주면 그 말을 알아챈다`, () => { for (const w of field.words) assert.ok(finder(field.words, table)(w.ask).some(h => h.id === w.id), w.ask); });
  // 처음 써 보는 사람은 화면의 굵은 말을 그대로 읽는다
  test(`${field.name}: 화면의 말을 그대로 읽으면 지운다`, () => { for (const w of field.words) for (const t of [w.word + '.', josa(w.word, '은', '는') + '요?', josa(w.word, '은', '는') + ' 어떻게 돼요?', w.word + ' 알려 주세요.']) assert.ok(finder(field.words, table)(t).some(h => h.id === w.id && h.sure), t); });
  test(`${field.name}: 점수표를 못 받아도 낱말로 찾는다`, () => assert.ok(field.words.filter(w => finder(field.words)(w.ask).some(h => h.id === w.id)).length >= field.words.length * .6));
}
const field = (await import('../content/interior.mjs')).default, table = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ear/sense/interior.json')));
test('읽은 말은 그 말뿐인 짧은 토막에서만 찾는다', async () => {
  const read = reader((await import('../content/gym.mjs')).default.words), ids = t => read(t).map(h => (h.sure ? '' : '?') + h.id);
  assert.deepEqual(ids('유효 기간은요?'), ['expire']); assert.deepEqual(ids('사은품 돌려주기 유효 기간 표준약관'), ['gift', 'expire', 'stdform']); assert.deepEqual(ids('여권 유효기간이 다 돼서 구청에 들렀다 왔어요.'), []); assert.deepEqual(ids('네, 알겠습니다.'), []);
});
test('한 번에 둘을 물으면 하나가 뭉개져도 둘 다 찾는다', async () => {
  const read = reader((await import('../content/pilates.mjs')).default.words), ids = t => read(t).map(h => h.id).sort();
  assert.deepEqual(ids('빠진 수업 보강이랑 따로 내는 돈은요?'), ['extra', 'makeup']); assert.deepEqual(ids('빠진 수업 보강은 이 없다로 내는 돈은요.'), ['extra', 'makeup']); assert.deepEqual(ids('빠진 수업 보강을 언제 하는지 물어봤더니 다음 주에 한다고 하더라고요'), []);
});
test('글자가 달라도 뜻이 같으면 같은 묶음이다', () => assert.deepEqual(gist('물건 상하면 갚아 줍니까'), gist('파손되면 배상하시나요')));
test('풀어서 한 말도 알아챈다', () => { const look = finder(field.words, table); assert.ok(look('뜯어낸 거 갖다 버리는 값은 누가 냅니까?').some(h => h.id === 'demolish')); });
test('낱말만 스친 잡담은 지우지 않는다', () => { for (const t of ['삼계탕으로 보양 좀 하셔야겠어요.', '집 살 때 잔금 치르느라 은행을 세 번 갔어요.', '사진 찍어 가도 돼요?', '남편이 그렇게 하자고 했어요.']) assert.deepEqual(finder(field.words, table)(t).filter(h => h.sure), [], t); });
// 그 말밖에 될 수 없는 표현도 소리만 같으면 다른 말이다. ‘비가 새’, ‘마대’, ‘어디까지예’, ‘재 보고’, ‘계약금 떼’, ‘직영으로’
test('값도 약속도 없는 말은 들은 말로 치지 않는다. 물어볼 말로 남는다', async () => {
  const say = async (f, id, vague, real) => {
    const own = (await import(`../content/${f}.mjs`)).default, sense = JSON.parse(fs.readFileSync(path.join(ROOT, `src/ear/sense/${f}.json`)));
    for (const written of [false, true]) { const look = finder(own.words, sense, written), has = t => look(t).some(h => h.id === id && h.sure);
      for (const t of vague) assert.ok(!has(t), `${f} ${id} ${written ? '글' : '말'}: ${t}`); for (const t of real) assert.ok(has(t), `${f} ${id} ${written ? '글' : '말'}: ${t}`); }
  };
  await say('interior', 'warranty', ['하자는 저희가 끝까지 책임집니다.', '하자는 걱정 안 하셔도 됩니다.'], ['하자는 1년까지 저희가 책임집니다.', '하자보수는 몇 년이에요?', '하자 생기면 무상으로 고쳐 드려요.', '하자보증기간 1년']);
  await say('interior', 'warranty', ['하자이행보증보험 발급해 드립니다.', '하자보증보험은 들어 드려요.', '하자이행보증증권 발행 포함'], ['무상 하자보수 1년, 하자이행보증보험 발급']);   // 보험을 들어 준다는 말만으로는 몇 년을 고쳐 주는지 모른다
  await say('interior', 'late', ['공사 늦어질 일 없어요.', '늦어질 일은 절대 없습니다.'], ['공사가 늦어지면 지체보상금 드립니다.', '늦어질 일은 없지만 늦으면 하루에 십만 원씩 물어 드려요.']);
  await say('interior', 'material', ['자재는 좋은 걸로만 씁니다.', '자재는 다 최고급으로 써요.'], ['자재는 어떤 회사 제품 쓰세요?', '마루는 동화 제품으로 들어가요.']);
  await say('interior', 'leak', ['누수는 저희 책임이 아닙니다.'], ['공사 전에 누수 있는지 봐 드려요.', '누수는 철거하면서 확인하고 사진 보내 드릴게요.']);
  for (const f of ['gym', 'pilates']) await say(f, 'refund', ['환불은 규정대로 해 드려요.', '환불은 약관대로 됩니다.'], ['중간에 그만두면 위약금 십 퍼센트 떼고 돌려드려요.', '환불은 표준약관대로 위약금 10퍼센트만 뗍니다.']);
});
test('소리만 같은 흔한 말은 지우지 않는다', () => {
  for (const t of ['요즘 인건비가 세서 그래요.', '엄마 데리고 한 번 더 올게요.', '제가 어디까지 얘기했죠?', '어제 보고 왔어요.', '계약금 때문에 왔어요.', '물이 세게 나와요?', '이 지경으로 해 놨어요.']) assert.deepEqual(finder(field.words, table)(t).filter(h => h.sure), [], t);
  assert.deepEqual(finder(field.words, table, true)('안녕하세요. 문의하신 욕실 공사비 세부 내역입니다.\n타일 180만 원\n설비 90만 원\n세면대 교체 30만 원\n합계 300만 원').filter(h => h.id === 'leak'), []);
});
// ‘직영’은 [지경]으로 소리 난다. 아이폰이 예시 상담을 듣고 실제로 이렇게 적었다
test('직영팀을 지경팀으로 받아 적어도 알아챈다', () => {
  const says = t => { const look = finder(field.words, table); for (const x of ['벽을 뜯어보고 배관이 낡았으면 추가 비용이 조금 나와요.', '그건 그때 말씀드릴게요.', '네, 알겠습니다.', '주차는 지하에 하시면 돼요.', '커피 드릴까요?', '네, 고맙습니다.', '아이가 둘이에요.', '그럼 다음 주에 뵐게요.', '살다가 문제가 생기면요.']) look(x); return look(t).filter(h => h.sure && h.id === 'manager').length; };
  assert.equal(says('저희 지경팀이 하니까 걱정 안 하셔도 돼요.'), 1); for (const t of ['어쩌다 집이 이 지경이 됐는지 저희도 몰라요.', '누수 때문에 미칠 지경이라 공사하려고요.']) assert.equal(says(t), 0, t);
});
test('붙여 넣은 견적서에서 낱말을 그대로 찾는다', () => {
  const got = finder(field.words, table, true)('총 공사비 2,350만원 (부가세 별도)\n철거 및 폐기물 처리 포함\n공사기간 12일\n계약금 30% 착공시 40% 완료후 30%\nAS 1년').filter(h => h.sure).map(h => h.id);
  for (const id of ['vat', 'demolish', 'period', 'pay', 'warranty']) assert.ok(got.includes(id), id);
});
test('아이폰 사파리에서도 열리게 듣기 메모리를 192MB까지만 잡는다', () => {
  const mjs = fs.readFileSync(path.join(ROOT, 'vendor/ort-192mb.mjs'), 'utf8'), worker = fs.readFileSync(path.join(ROOT, 'src/ear/worker.js'), 'utf8');
  assert.match(mjs, /for\(let p of\[3072,2560,2240\]\)try\{return new WebAssembly\.Memory\(\{initial:256,maximum:p,shared:!0\}\)/); assert.doesNotMatch(mjs, /maximum:65536/); assert.match(worker, /mjs: '\/vendor\/ort-192mb\.mjs'/);
});
// 뒤돌아보기 정규식을 파일에 바로 적으면 iOS 16.3까지는 파일을 읽지도 못해 단추가 모두 죽는다. 말 목록의 규칙은 match.js가 하나씩 열어 보며 건너뛴다
test('아이폰 옛 판에서도 화면 코드가 열린다', () => { for (const f of ['app.js', 'listen.js', 'ko.js', 'fresh.js', 'days.js', 'fill.js', 'card.js', 'keep.js', 'ear/find.js', 'ear/match.js', 'ear/gist.js', 'ear/sense.js', 'ear/again.js', 'ear/moonshine.js', 'ear/worker.js', 'ear/mic.js']) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /\(\?<[=!]/, f); });
test('길이 한도나 되풀이에 걸려 끊긴 글은 되묻지 않는다', () => assert.match(fs.readFileSync(path.join(ROOT, 'src/ear/moonshine.js'), 'utf8'), /if \(best !== END\) return text;/));
test('글을 토막 내는 법', async () => { const { pieces } = await import('../src/ear/sense.js'); assert.deepEqual(pieces('철거비는 들어 있어요. 폐기물은요? 그건 따로 내셔야 됩니다'), ['철거비는 들어 있어요.', '폐기물은요?', '그건 따로 내셔야 됩니다']); });
test('아이폰에서 긴 창이 한가운데부터 열리지 않는다', () => assert.match(fs.readFileSync(path.join(ROOT, 'src/app.css'), 'utf8'), /\.sheet \.body \{[^}]*align-content: safe center/));
test('듣기 파일을 여는 사이에 한 말도 놓치지 않게 마이크를 먼저 열고, 들고 있던 소리부터 넘긴다', () => {
  const app = fs.readFileSync(path.join(ROOT, 'src/app.js'), 'utf8'), ear = fs.readFileSync(path.join(ROOT, 'src/listen.js'), 'utf8'), open = app.indexOf('.open(mic)'), ready = app.indexOf('await ready(listen');
  assert.ok(open > 0 && open < ready && ready < app.indexOf('ear.start()')); assert.match(ear, /for \(const data of kept\) this\.#worker\.postMessage\(\{ type: 'pcm', data \}/);
});
test('인터넷이 끊겨도 돌도록 화면 코드가 부르는 파일을 모두 받아 둔다', () => {
  const first = fs.readFileSync(path.join(ROOT, 'src/sw.js'), 'utf8').match(/const FIRST = (.*);/)[1], list = new Function(`return ${first}`)(), seen = new Set(), look = f => { if (seen.has(f)) return; seen.add(f); for (const [, to] of fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').matchAll(/^import .*? from '([./][^']+)'/gm)) if (!to.startsWith('/vendor')) look(path.posix.normalize(to.startsWith('/') ? to.slice(1) : path.posix.join(path.posix.dirname(f), to))); };
  look('app.js'); look('ear/worker.js'); for (const f of seen) assert.ok(list.includes('/' + f), f);
});
