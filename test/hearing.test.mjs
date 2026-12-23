// 적어 둔 정확도가 저장소에 든 자료로 다시 센 값과 같은지 본다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { score, rows, each } from '../scripts/eval/score.mjs';

const now = await score();
test('data/hearing.json은 시험 대본, 받아 적은 글, 점수표로 다시 센 값과 같다', () => assert.deepEqual(JSON.parse(fs.readFileSync(new URL('../data/hearing.json', import.meta.url))), now));
test('docs/hearing.md의 표도 그 값이다', () => { const doc = fs.readFileSync(new URL('../docs/hearing.md', import.meta.url), 'utf8'); for (const row of [...rows(now), each(now)]) assert.ok(doc.includes(row), row); });
test('시험 대본은 가르칠 때 쓴 대본과 겹치지 않고, 녹음마다 조용한 자리와 시끄러운 자리의 글이 다 있다', () => {
  for (const id of Object.keys(now.text)) {
    const J = f => JSON.parse(fs.readFileSync(new URL(`${f}.json`, import.meta.url))), tested = J(`dialogues/${id}-test`), taught = J(`dialogues/${id}-dev`), heard = J(`heard/${id}`), said = new Set(taught.flatMap(g => g.lines.map(l => l.text)).filter(t => t.length > 14));
    for (const g of tested) for (const l of g.lines) assert.ok(!said.has(l.text), `${id} ${g.id} ${l.text}`);
    for (const [talk, where] of Object.entries(heard.talks)) { assert.ok(tested.some(g => g.id === talk)); assert.ok(where.calm.length > 10 && where.busy.length > 10); }
    assert.equal(heard.lines.robot.length, J(`lines/${id}`).length);
  }
});
