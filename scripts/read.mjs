// 규칙을 다듬을 때 쓰는 도구: 말마다 걸린 문장을 읽는다.  node scripts/read.mjs interior [말id,말id|all] [문장 수]
import { answers } from './lib/cache.mjs';
import { sentences, hits } from './lib/text.mjs';
const [id = 'interior', pick = 'all', max = '0'] = process.argv.slice(2);
const field = (await import(`../content/${id}.mjs`)).default;
const all = [...answers(field.slugs)].map(a => ({ ...a, s: sentences(a.text) }));
const rows = field.words.map(w => {
  const found = all.map(a => ({ a, h: hits(w, a.s) })).filter(x => x.h.length);
  return { w, n: found.length, found };
}).sort((x, y) => x.n - y.n);
console.log(`${field.name}: 답 ${all.length}편, 측정 주 ${[...new Set(all.map(a => a.week))].join(' ')}`);
for (const { w, n, found } of rows) {
  if (pick !== 'all' && !pick.split(',').includes(w.id)) continue;
  console.log(`\n${String(n).padStart(4)}편 ${(n / all.length * 100).toFixed(1).padStart(5)}%  ${w.word} [${w.id}]`);
  const seen = new Set(); let k = 0;
  for (const { a, h } of found) for (const s of h) {
    const key = s.replace(/\W/g, '').slice(0, 50) || s; if (seen.has(s)) continue; seen.add(s);
    if (k++ < +max) console.log(`      ${s.slice(0, 170)}  (${a.week.slice(5)} ${a.ai})`);
  }
}
