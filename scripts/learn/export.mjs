// 학습 자료를 글 조각으로 바꿔 파이썬에 넘긴다. 자르는 방법은 브라우저가 쓰는 것과 같은 함수(src/ear/sense.js)다.
//   node scripts/learn/export.mjs interior <나갈 파일>
import fs from 'node:fs'; import path from 'node:path'; import { grams, pieces } from '../../src/ear/sense.js'; import { compile, scan } from '../../src/ear/match.js'; import pairs from './pairs.mjs';
const [id, out] = process.argv.slice(2), ROOT = path.resolve(import.meta.dirname, '../..');
const field = (await import(`../../content/${id}.mjs`)).default, read = f => fs.existsSync(path.join(ROOT, f)) ? JSON.parse(fs.readFileSync(path.join(ROOT, f))) : null;
const rows = [], rules = compile(field.words), add = (src, text, labels, group = '') => rows.push({ src, text, labels, group, rule: scan(text, rules).map(h => h.id), grams: [...grams(text)] });
const talk = [...(read(`test/utterances/${id}.json`) || []), ...(pairs[id] ? [pairs[id]] : [])];
talk.forEach((voice, v) => { for (const [w, list] of Object.entries(voice.said)) for (const t of list) add('said', t, [w], 'v' + v); for (const t of voice.none) add('none', t, [], 'v' + v); });
// 필라테스는 같은 말을 쓰는 헬스장의 말투도 함께 배운다. 헬스장은 제 말투만 배운 쪽이 나았다
const KIN = { pilates: 'gym' }, mine = new Set(field.words.map(w => w.id)), had = new Set(rows.map(r => r.text));
for (const voice of KIN[id] ? read(`test/utterances/${KIN[id]}.json`) : []) { for (const [w, list] of Object.entries(voice.said)) if (mine.has(w)) for (const t of list) if (!had.has(t)) add('said', t, [w], 'kin'); for (const t of voice.none) if (!had.has(t)) add('none', t, [], 'kin'); }
for (const w of field.words) add('ask', w.ask, [w.id]);
for (const part of ['dev', 'test']) for (const g of read(`test/dialogues/${id}-${part}.json`) || []) g.lines.forEach((l, n) => { for (const p of pieces(l.text)) add(part, p, l.said, `${g.id}:${n}`); });
fs.writeFileSync(out, JSON.stringify({ ids: field.words.map(w => w.id), rows })); console.log(rows.length, '줄');
