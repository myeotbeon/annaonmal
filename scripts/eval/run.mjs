// 정답을 붙인 상담 대본으로 말 찾기를 잰다.
//   node scripts/eval/run.mjs interior test                       대본 글자를 그대로 넣는다
//   node scripts/eval/run.mjs interior test <소리 폴더> calm      <편 번호>.calm.wav(16kHz)를 받아쓰기부터 한다
// 덧붙이는 말: 표=<파일>(다른 점수표로), 자세히(틀린 줄을 모두 적는다), 규칙만(분류기 없이), 받아쓰기만(채점하지 않고 받아 적어 두기만), 편 번호들
import fs from 'node:fs'; import path from 'node:path'; import { finder } from '../../src/ear/find.js'; import { asks } from '../../src/ear/again.js';
const ROOT = path.resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), flag = w => args.includes(w) && !!args.splice(args.indexOf(w), 1);
const loud = flag('자세히'), plain = flag('규칙만'), onlyHear = flag('받아쓰기만'), other = args.findIndex(a => a.startsWith('표=')), use = other < 0 ? '' : args.splice(other, 1)[0].slice(2), [id, part, dir, state, ...only] = args;
const field = (await import(`../../content/${id}.mjs`)).default, table = use || path.join(ROOT, `src/ear/sense/${id}.json`);
const sense = !plain && fs.existsSync(table) ? JSON.parse(fs.readFileSync(table)) : null, sum = { talks: 0, lines: 0, sec: 0, said: [0, 0, 0], none: [0, 0, 0] };

for (const g of JSON.parse(fs.readFileSync(path.join(ROOT, `test/dialogues/${id}-${part}.json`)))) {
  let texts = g.lines.map(l => l.text);
  if (dir) {
    const file = path.join(dir, `${g.id}.${state}.wav`), memo = file.replace('.wav', '.json'); if (!fs.existsSync(file) || (only.length && !only.includes(g.id))) continue;
    if (!fs.existsSync(memo)) { const { hear, wav } = await import('./hear.mjs'); fs.writeFileSync(memo, JSON.stringify(await hear(wav(file), asks(field)))); }
    const heard = JSON.parse(fs.readFileSync(memo)); texts = heard.map(p => p.text); sum.sec += heard.at(-1).to; if (onlyHear) { console.log(g.id, state, texts.length, '토막'); continue; }
  }
  const look = finder(field.words, sense), got = new Map(), want = new Map();
  for (const l of g.lines) for (const w of l.said) want.set(w, [...(want.get(w) || []), l.text]);
  for (const t of texts) for (const h of look(t)) if (!got.get(h.id)?.sure && (h.sure || !got.has(h.id))) got.set(h.id, { ...h, from: t });
  sum.talks++; sum.lines += g.lines.length;
  for (const w of field.words) {
    const h = got.get(w.id), level = !h ? 0 : h.sure ? 2 : 1; sum[want.has(w.id) ? 'said' : 'none'][level]++;
    if (loud && want.has(w.id) && level < 2) console.log(`${level ? '비슷' : '놓침'} ${g.id} ${w.id}: ${want.get(w.id).join(' / ')}`);
    if (loud && !want.has(w.id) && level) console.log(`${level === 2 ? '잘못' : '애매'} ${g.id} ${w.id}: “${h.phrase}” ← ${h.from}`);
  }
}
const pct = (a, i) => `${a[i]}(${(100 * a[i] / a.reduce((x, y) => x + y)).toFixed(1)}%)`;
if (!onlyHear) console.log(`${part}${state ? ' ' + state : ''} 대본 ${sum.talks}편 ${sum.lines}줄${sum.sec ? ` ${(sum.sec / 60).toFixed(1)}분` : ''}. 나온 말 ${sum.said.reduce((x, y) => x + y)}개: 지움 ${pct(sum.said, 2)}, 비슷 ${pct(sum.said, 1)}, 놓침 ${pct(sum.said, 0)}. 안 나온 말 ${sum.none.reduce((x, y) => x + y)}개: 잘못 지움 ${pct(sum.none, 2)}, 비슷 ${pct(sum.none, 1)}, 맞게 남김 ${pct(sum.none, 0)}. 100줄에 잘못 지움 ${(100 * sum.none[2] / sum.lines).toFixed(2)}`);
