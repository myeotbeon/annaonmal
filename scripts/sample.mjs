// 견본 상담의 시간표를 만든다: 사이트와 같은 듣기 엔진으로 받아 적고, 걸린 말을 붙인다.
//   node scripts/sample.mjs <업종> <견본 폴더>     폴더에는 00_C.mp3처럼 줄마다 한 파일과 이어 붙인 sample16.wav가 있다
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process';
import { hear, wav } from './eval/hear.mjs'; import { finder } from '../src/ear/find.js'; import { asks } from '../src/ear/again.js';
const [id, dir] = process.argv.slice(2), ROOT = path.resolve(import.meta.dirname, '..'), GAP = .6;
const field = (await import(`../content/${id}.mjs`)).default, table = path.join(ROOT, `src/ear/sense/${id}.json`);
const look = finder(field.words, fs.existsSync(table) ? JSON.parse(fs.readFileSync(table)) : null);
let t = 0; const turns = fs.readdirSync(dir).filter(f => /^\d+_[SC]\.mp3$/.test(f)).sort().map(f => {
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-i', path.join(dir, f)]).stderr.toString());
  const from = t, len = +m[1] * 3600 + +m[2] * 60 + +m[3]; t += len + GAP; return { who: f[3], from, to: from + len };
});
const pcm = wav(path.join(dir, 'sample16.wav')), seen = new Map(), lines = [];
for (const s of await hear(pcm, asks(field))) {
  const mid = (s.at + s.to) / 2, turn = turns.find(x => mid >= x.from && mid <= x.to + GAP) || turns.at(-1);
  const hits = look(s.text).filter(h => !(seen.get(h.id) || (seen.has(h.id) && !h.sure))); hits.forEach(h => seen.set(h.id, h.sure));
  lines.push({ at: s.at, to: s.to, who: turn.who, text: s.text, hits });
}
fs.mkdirSync(path.join(ROOT, 'src/sample'), { recursive: true });
fs.writeFileSync(path.join(ROOT, `src/sample/${id}.json`), JSON.stringify({ seconds: +(pcm.length / 16000).toFixed(1), lines }, null, 1) + '\n');
for (const l of lines) console.log(l.who, l.text, '→', l.hits.map(h => `${h.sure ? '' : '?'}${h.id}(${h.phrase})`).join(', '));
console.log('나온 말', [...seen.values()].filter(Boolean).length, '비슷한 말', [...seen.values()].filter(x => !x).length, '/', field.words.length);
