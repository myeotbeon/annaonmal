// 정확도를 저장소 안의 것만으로 다시 센다. docs/hearing.md의 표가 이 값이다.
//   node scripts/eval/score.mjs         세어 보고 data/hearing.json과 견준다
//   node scripts/eval/score.mjs 쓰기    data/hearing.json과 docs/hearing.md의 표를 새로 쓴다
// 쓰는 것: 시험 대본(test/dialogues), 그 녹음을 사이트의 듣기 엔진이 받아 적은 글(test/heard), 시험 대본을 빼고 가르친 점수표(test/blind),
// 한 줄만 던진 말(test/lines). 화면의 말을 읽은 것과 한 줄 시험은 가르칠 때 쓴 적이 없어 사이트에 싣는 점수표로 센다
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { finder } from '../../src/ear/find.js';
const ROOT = path.resolve(import.meta.dirname, '../..'), read = f => fs.readFileSync(path.join(ROOT, f)), json = f => JSON.parse(read(f)), IDS = ['interior', 'moving', 'gym', 'pilates', 'postpartum', 'funeral'];
export const blind = id => JSON.parse(zlib.brotliDecompressSync(read(`test/blind/${id}.json.br`)));

/** 상담마다 나온 말 가운데 지운 것, 안 나온 말 가운데 잘못 지운 것. clean은 잘못 지운 말이 하나도 없던 상담 수, most는 한 상담에서 잘못 지운 말이 가장 많을 때의 수 */
function judge(words, table, talks) {
  const said = [0, 0], not = [0, 0]; let clean = 0, most = 0;
  for (const { lines, texts } of talks) {
    const look = finder(words, table), want = new Set(lines.flatMap(l => l.said)), got = new Set(texts.flatMap(t => look(t).filter(h => h.sure).map(h => h.id)));
    for (const w of words) { const k = want.has(w.id) ? said : not; k[1]++; if (got.has(w.id)) k[0]++; }
    const wrong = [...got].filter(id => !want.has(id)).length; if (!wrong) clean++; most = Math.max(most, wrong);
  }
  return { said, not, clean, most };
}
/** 말마다 분명히 나왔으면 true, 비슷하게만 들렸으면 false */
function marks(look, texts) { const got = new Map(); for (const t of texts) for (const h of look(t)) if (!got.get(h.id)) got.set(h.id, h.sure); return got; }

export async function score() {
  const text = {}, voice = {}, aloud = { words: 0, person: { ask: [0, 0], bare: [0, 0] }, robot: { ask: [0, 0], bare: [0, 0] } }, none = () => ({ said: 0, near: 0, wrong: 0 }), line = { lines: 0, said: 0, text: none(), person: none(), robot: none() };
  for (const id of IDS) {
    const { words } = (await import(`../../content/${id}.mjs`)).default, talks = json(`test/dialogues/${id}-test.json`), heard = json(`test/heard/${id}.json`), tested = blind(id), shipped = json(`src/ear/sense/${id}.json`);
    text[id] = { talks: talks.length, lines: talks.reduce((n, g) => n + g.lines.length, 0), ...judge(words, tested, talks.map(g => ({ lines: g.lines, texts: g.lines.map(l => l.text) }))) };
    const played = talks.filter(g => heard.talks[g.id]), hear = where => judge(words, tested, played.map(g => ({ lines: g.lines, texts: heard.talks[g.id][where].map(p => p.text) })));
    voice[id] = { talks: played.length, lines: played.reduce((n, g) => n + g.lines.length, 0), minutes: +(played.reduce((n, g) => n + heard.talks[g.id].calm.at(-1).to, 0) / 60).toFixed(1), calm: hear('calm'), busy: hear('busy') };
    aloud.words += words.length;
    for (const who of ['person', 'robot']) for (const way of ['ask', 'bare']) for (const sure of marks(finder(words, shipped), heard.read[who][way]).values()) aloud[who][way][sure ? 0 : 1]++;
    const lines = json(`test/lines/${id}.json`); line.lines += lines.length; line.said += lines.reduce((n, l) => n + l.said.length, 0);
    for (const who of ['text', 'person', 'robot']) lines.forEach((l, i) => {
      const got = marks(finder(words, shipped), who === 'text' ? [l.text] : heard.lines[who][i] || []);
      for (const w of l.said) if (got.get(w)) line[who].said++; else if (got.has(w)) line[who].near++;
      for (const [w, sure] of got) if (sure && !l.said.includes(w) && !l.near.includes(w)) line[who].wrong++;
    });
  }
  return { text, voice, read: aloud, line };
}
export const total = (part, key) => IDS.reduce(([a, b], id) => { const [x, y] = key(part[id]); return [a + x, b + y]; }, [0, 0]);

/** 상담 하나로 보면 얼마나 잘못 지웠나. docs/hearing.md와 /how/에 이 문장이 그대로 들어간다 */
export function each({ text, voice }) {
  const all = (part, key) => IDS.map(id => [part[id].talks, key(part[id])]).reduce((s, [n, v]) => ({ talks: s.talks + n, clean: s.clean + v.clean, most: Math.max(s.most, v.most) }), { talks: 0, clean: 0, most: 0 });
  const t = all(text, v => v), calm = all(voice, v => v.calm), busy = all(voice, v => v.busy);
  return `상담 하나로 보면, 대본 ${t.talks}편 가운데 ${t.clean}편은 잘못 지운 말이 하나도 없었고 나머지도 ${t.most === 1 ? '한 ' : t.most}가지를 넘지 않았습니다. 소리로 들려준 ${calm.talks}편은 조용한 자리에서 ${calm.clean}편, 옆 상담이 들리는 자리에서 ${busy.clean}편에 잘못 지운 말이 없었고, 많아야 ${Math.max(calm.most, busy.most) === 1 ? '한' : Math.max(calm.most, busy.most)} 가지였습니다.`;
}

const NAME = { interior: '인테리어', moving: '이사', gym: '헬스장', pilates: '필라테스', postpartum: '산후조리원', funeral: '장례식장' };
/** docs/hearing.md의 표에서 값이 든 줄. 첫 칸이 이름이다 */
export function rows({ text, voice, read, line }) {
  const cell = v => `${v.said.join(' / ')} · ${v.not.join(' / ')}`, sum = (part, key) => cell({ said: total(part, v => key(v).said), not: total(part, v => key(v).not) }), one = v => `${v.said} / ${line.said} | ${v.near} | ${v.wrong} |`, said = v => `${v.ask.join(' · ')} | ${v.bare.join(' · ')} |`;
  return [
    ...IDS.map(id => `| ${NAME[id]} | ${cell(text[id])} (${text[id].talks}편) | ${cell(voice[id].calm)} (${voice[id].talks}편) | ${cell(voice[id].busy)} |`),
    `| 모두 | ${sum(text, v => v)} | ${sum(voice, v => v.calm)} | ${sum(voice, v => v.busy)} |`,
    `| 사람에 가까운 합성 목소리(ElevenLabs) | ${said(read.person)}`, `| 기계음이 섞인 옛 목소리(윈도 내장) | ${said(read.robot)}`,
    `| 글자를 그대로 | ${one(line.text)}`, `| 사람에 가까운 합성 목소리 여섯 | ${one(line.person)}`, `| 기계음이 섞인 옛 목소리 | ${one(line.robot)}`,
  ];
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const now = await score(), file = path.join(ROOT, 'data/hearing.json'), doc = path.join(ROOT, 'docs/hearing.md'), body = JSON.stringify(now, null, 1).replace(/\[\s+(\d+),\s+(\d+)\s+\]/g, '[$1, $2]') + '\n', lines = rows(now);
  console.log(lines.join('\n'));
  if (process.argv.includes('쓰기')) {
    fs.writeFileSync(file, body); const first = l => l.split('|')[1]?.trim();
    fs.writeFileSync(doc, fs.readFileSync(doc, 'utf8').split('\n').map(l => l.startsWith('상담 하나로 보면,') ? each(now) : (l.startsWith('| ') && lines.find(r => first(r) === first(l))) || l).join('\n'));
  } else console.log(fs.readFileSync(file, 'utf8') === body ? 'data/hearing.json과 같습니다' : 'data/hearing.json과 다릅니다');
}
