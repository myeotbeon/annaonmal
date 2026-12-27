// GenRank.com API에서 업종별 질문의 답변을 받아, 말마다 몇 편이 그 말을 했는지 센다.
//   node scripts/collect.mjs                 새 주의 답변을 받고 다시 센다
//   node scripts/collect.mjs --weeks 6       모자란 지난 주도 채운다(기본 6주)
//   node scripts/collect.mjs --offline       받아 둔 답변으로 다시 세기만 한다
// 키는 환경 변수 GENRANK_API_KEY에서만 읽는다. 답변 원문은 .cache에만 두고, data에는 센 값과 짧은 인용만 남긴다.
import fs from 'node:fs';
import path from 'node:path';
import * as cache from './lib/cache.mjs';
import { find, step } from './lib/count.mjs';
import { clean, sentences, fee, asksBack } from './lib/text.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const API = 'https://www.genrank.com/api/v2';
const arg = (name, or) => { const i = process.argv.indexOf('--' + name); return i < 0 ? or : process.argv[i + 1] ?? true; };
const WEEKS = +arg('weeks', 6), OFFLINE = process.argv.includes('--offline');
const fields = [];
for (const f of fs.readdirSync(path.join(ROOT, 'content')).filter(f => f.endsWith('.mjs')).sort())
  fields.push((await import(`../content/${f}`)).default);

// ── 받기 ─────────────────────────────────────────────
const wait = ms => new Promise(r => setTimeout(r, ms));
let last = 0;
async function call(route, params = {}) {
  const url = `${API}${route}?${new URLSearchParams({ language: 'ko', ...params })}`;
  for (let turn = 0; turn < 4; turn++) {
    await wait(Math.max(0, last + 2100 - Date.now())); last = Date.now();   // 분당 30건 한도 안에서
    let res;
    try { res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` }, signal: AbortSignal.timeout(60000) }); }
    catch { await wait(4000 * (turn + 1)); continue; }
    if (res.ok) return res.json();
    const after = +res.headers.get('retry-after') || 30;
    if (res.status === 429 && after > 120) throw Object.assign(new Error('오늘 한도를 다 썼습니다'), { quota: true });
    if (res.status === 429 || res.status >= 500) { await wait((res.status === 429 ? after + 1 : 4 * (turn + 1)) * 1000); continue; }
    throw new Error(`${res.status} ${route}`);
  }
  throw new Error(`네 번 시도했지만 받지 못했습니다: ${route}`);
}

if (!OFFLINE) {
  if (!process.env.GENRANK_API_KEY) { console.error('GENRANK_API_KEY가 없습니다. 받아 둔 답변만 세려면 --offline을 붙이세요.'); process.exit(1); }
  const first = await call(`/questions/${fields[0].slugs[0]}/results`);
  const now = first.week_start; cache.write(now, fields[0].slugs[0], first);
  let got = 0;
  try {
    for (let k = 0; k < WEEKS; k++) for (const f of fields) for (const slug of f.slugs) {
      const week = step(now, -7 * k);
      if (cache.has(week, slug)) continue;
      try { cache.write(week, slug, await call(`/questions/${slug}/results`, { week })); got++; }
      catch (e) { if (e.quota) throw e; console.warn('건너뜀', week, slug, e.message); }
    }
  } catch (e) { console.warn(e.message, '— 여기까지 받은 것으로 셉니다'); }
  console.log(`새로 받은 답변 묶음 ${got}개, 마지막 측정 주 ${now}`);
}

// ── 세기 ─────────────────────────────────────────────
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
for (const f of fields) {
  const weeks = cache.weeks().filter(w => f.slugs.some(s => cache.has(w, s))).slice(-WEEKS);
  const all = [...cache.answers(f.slugs, weeks)];
  if (!all.length) { console.warn(f.name, '받아 둔 답변이 없습니다'); continue; }
  const tally = (list, key) => list.reduce((o, a) => (o[a[key]] = (o[a[key]] || 0) + 1, o), {});
  const words = {}, used = new Set(), branded = brands(all, f.skip);
  for (const { w, found } of find(f.words, all).sort((x, y) => x.found.length - y.found.length)) {   // 드문 말부터 인용할 문장을 고른다
    words[w.id] = { n: found.length, marks: found.map(x => x.a.i), weeks: tally(found.map(x => x.a), 'week'), questions: tally(found.map(x => x.a), 'slug'), quotes: quotes(w, found, used, branded) };
  }
  const questions = f.slugs.filter(s => all.some(a => a.slug === s)).map(slug => {
    const mine = all.filter(a => a.slug === slug);
    return { slug, text: mine[0].question, answers: mine.length };
  });
  const cells = Object.fromEntries(weeks.map(week => [week, questions.map(q => all.filter(a => a.week === week && a.slug === q.slug).length)]));   // 답 번호가 어느 주 어느 질문인지 되찾는 표
  const form = /표준\s?((이사|이용|시공|도급|공사|인테리어)\s?)?(약관|계약서)/, ftc = new RegExp(`(공정\\s?거래\\s?위원회|공정위)[^.\\n]{0,12}${form.source}`), many = re => all.filter(a => re.test(clean(a.text))).length;
  const named = many(form), ftcNamed = many(ftc);   // ‘표준약관’이나 ‘표준계약서’라는 말이 나온 답(플랫폼이나 업체가 만든 계약서를 부른 답도 몇 편 있다)과, 공정거래위원회 것이라고까지 말한 답
  const priced = all.map((a, i) => ({ a, i, list: sentences(a.text).filter(fee) })).filter(x => x.list.length), fees = priced.map(x => x.i);   // 위약금으로 얼마를 떼는지 말한 답의 번호
  const asked = weeks.flatMap(w => f.slugs.filter(s => cache.has(w, s)).flatMap(s => { const { models = [], responses = [] } = cache.read(w, s); return responses.filter(r => asksBack(r.response_text || '')).map(r => ({ week: w, ai: models.find(m => m.model_id === r.model_id)?.name || r.model_id })); }));   // 지역만 되묻고 끝나 셈에서 뺀 답
  const from = { source: 'GenRank.com API v2, GET /questions/{slug}/results?language=ko&week={측정 주}', responses: weeks.reduce((n, w) => n + f.slugs.filter(s => cache.has(w, s)).length, 0), made: 'scripts/collect.mjs가 위 응답의 답 원문을 세어 만든 파일. 손으로 고치지 않는다' };
  const last = {}; for (const { ai, week } of [...all, ...asked]) if (!(last[ai] >= week)) last[ai] = week;
  const until = Object.fromEntries(Object.entries(last).filter(([, w]) => w !== weeks.at(-1)));   // 마지막 측정에서는 묻지 않은 AI와, 마지막으로 물은 주. 되묻기만 한 답도 물은 것으로 친다
  const ais = [...new Set(all.map(a => a.ai))].sort(), by = all.map(a => ais.indexOf(a.ai));   // 답 번호마다 어느 AI의 답인지
  const out = { ...from, field: f.id, weeks, answers: all.length, asked: asked.length, askedBy: tally(asked, 'ai'), named, ftcNamed, fees, feeSays: quotes({ ai: [/위약금|해약금|배상금/] }, priced, new Set(), branded), byWeek: tally(all, 'week'), cells, byAI: tally(all, 'ai'), until, ais, by, questions, words };
  fs.writeFileSync(path.join(ROOT, 'data', f.id + '.json'), JSON.stringify(out, null, 1).replace(/\[[\d,\s]+\]/g, m => m.replace(/\s+/g, '')) + '\n');
  console.log(`${f.name}: 답 ${all.length}편(되묻기만 한 ${asked.length}편은 뺌), 질문 ${questions.length}개, ${weeks[0]}~${weeks.at(-1)}, 표준약관이라는 말 ${named}편(공정거래위원회까지 ${ftcNamed}편), 그만두는 말 ${new Set(f.quit.flatMap(id => words[id].marks)).size}편, 위약금이 얼마인지 ${fees.length}편`);
}

/** 이 업종의 답에 딸려 온 업체 이름이 글에 들었는가. 띄어쓰기가 달라도 본다. extra는 이름 목록에 없던 별칭(content의 skip) */
function brands(all, extra) {
  const bare = t => t.replace(/\s+/g, ''), open = /소비자원|공정거래|네이버|카카오|구글|지도|예약/, list = [...new Set(all.flatMap(a => a.names))].filter(n => n.trim().length > 2 && !open.test(n)).map(n => [n, bare(n)]);
  return text => { const t = bare(text); return list.some(([n, b]) => text.includes(n) || (b.length > 3 && t.includes(b))) || !!extra?.test(text); };
}

/** 보여 줄 문장을 고른다. 업체 이름이 든 문장은 빼고, 확인하라는 조언과 다른 말에 아직 안 쓴 문장을 먼저. 드물게 나온 말은 여덟 편까지 모두 싣는다. */
function quotes(word, found, used, branded) {
  const pool = [];
  for (const { a, list } of found) for (const s of list) {
    let text = s.replace(/^\|\s*|\s*\|$/g, '').replace(/\s*\|\s*/g, ' / ').replace(/\s+(\S{1,12}\+\d+|\d{1,2})(\s*\.)?$/, '').replace(/^["'“”]+|["'“”]+$/g, m => m.length > 1 ? '' : m).trim();   // 끝에 붙은 각주 번호와 ‘출처+1’을 뗀다
    if (text[0] === '(' && !text.includes(')')) text = text.slice(1);
    if (a.names.some(n => n.length > 1 && text.includes(n)) || branded(text)) continue;   // 업체 이름이 든 문장
    if (/_\w{4,}|\d"|�|\\|\.\.\.|…|\.(kr|com)\b|Tistory|^[^(]*\)|\([^)]*$|[“"][^”"]*$|(나요|까요)\?$/.test(text)) continue;   // 깨졌거나 잘린 조각, AI가 되묻는 말
    const near = word.ai.map(r => r.exec(text)).find(Boolean);
    if (text.length < 14 || text.length > 170 || !near) continue;
    pool.push({ text, ai: a.ai, week: a.week, slug: a.slug, cost: Math.abs(text.length - 62) + (/[/]/.test(text) ? 25 : 0) + (/[다요음함임됨]$/.test(text) ? 0 : 20) + (used.has(text) ? 60 : 0) - (/확인|명시|요청|물어|받아|적어|넣/.test(text) ? 14 : 0) });
  }
  const seen = new Set(), who = {}, out = [], max = found.length <= 8 ? 8 : 4;
  for (const q of pool.sort((x, y) => x.cost - y.cost || (x.week < y.week ? 1 : -1))) {
    const key = q.text.replace(/\W|\s/g, '') || q.text, short = q.text.slice(0, 18);
    if (seen.has(short) || (found.length > 8 && (who[q.ai] || 0) >= 2)) continue;
    seen.add(short); who[q.ai] = (who[q.ai] || 0) + 1;
    out.push({ text: q.text, ai: q.ai, week: q.week, slug: q.slug }); used.add(q.text);
    if (out.length === max) break;
  }
  return out;
}
