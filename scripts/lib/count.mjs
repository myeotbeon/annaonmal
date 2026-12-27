// 답 원문에서 말마다 몇 편이 그 말을 했는지 센다. 모으는 스크립트(collect.mjs)와 배포 서버(api/week.mjs)가 함께 쓴다.
import { sentences, hits, asksBack } from './text.mjs';
import { count } from '../../src/count.js';
import { aiSlug } from '../../src/ko.js';

/** GenRank.com의 질문 하나 응답 → 답 목록 [{week, slug, question, ai, text, names}]. 빈 답과, 지역만 되묻고 끝난 답은 뺀다 */
export function answersOf(body, week, slug) {
  const name = Object.fromEntries((body.models || []).map(m => [m.model_id, m.name]));
  return (body.responses || []).map(r => ({ r, text: (r.response_text || '').trim() })).filter(x => x.text && !asksBack(x.text)).map(({ r, text }) => ({
    week, slug, question: body.question.text, ai: name[r.model_id] || r.model_id.split('/').pop(), text, names: (r.entities || []).map(e => e.name) }));
}

/** 말마다 그 말을 한 답과 걸린 문장: [{w, found: [{a, list}]}]. a.i는 답 번호 */
export function find(words, answers) {
  const all = answers.map((a, i) => ({ ...a, i, list: sentences(a.text) }));
  return words.map(w => ({ w, found: all.map(a => ({ a, list: hits(w, a.list) })).filter(x => x.list.length) }));
}

/** 하루씩 옮긴 날짜: step('2026-12-20', 7) → '2026-12-27' */
export const step = (date, n) => { const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** 저장해 둔 값(data/*.json) → 답 한 편이 한 줄: {week, slug, ai, said: [그 답이 한 말]}. 답 번호는 측정 주, 질문 차례로 붙어 있고, 어느 AI의 답인지는 by에 있다 */
export function rowsOf(data) {
  const rows = data.weeks.flatMap(week => data.questions.flatMap((q, k) => Array.from({ length: data.cells[week][k] }, () => ({ week, slug: q.slug, said: [] }))));
  data.by.forEach((k, i) => rows[i].ai = data.ais[k]);
  for (const [id, w] of Object.entries(data.words)) for (const i of w.marks) rows[i].said.push(id);
  return rows;
}

/** 줄을 표로 접는다. 답 번호마다 어느 질문(of)에 어느 AI(by)가 한 답인지, 말마다 그 말을 한 답의 번호(marks). 브라우저에는 이 표만 보낸다 */
export function table(rows, ids) {
  const list = key => [...new Set(rows.map(r => r[key]))], asks = list('slug'), ais = list('ai');
  return { asks, ais: ais.map(aiSlug), of: rows.map(r => asks.indexOf(r.slug)), by: rows.map(r => ais.indexOf(r.ai)), marks: Object.fromEntries(ids.map(id => [id, rows.flatMap((r, i) => r.said.includes(id) ? [i] : [])])) };
}

/** 업종 하나의 표. 한 번 만들면 그대로 쓴다 */
export const tableOf = f => f.table ??= table(rowsOf(f.data), f.words.map(w => w.id));

/**
 * 저장해 둔 값(base)에 새로 잰 주를 더하고, 그만큼 오래된 주를 뺀다.
 * ask(slug, week?)는 GenRank.com 응답을 돌려주는 함수. week를 안 주면 가장 최근 주를 준다. 재기를 끝낸 질문이면 null을 준다.
 */
export async function recount(field, base, ask) {
  let lead, newest; for (lead of field.slugs) if (newest = await ask(lead)) break;   // 아직 재고 있는 첫 질문으로 가장 최근 주를 안다
  const rows = rowsOf(base), added = [], last = newest?.week_start || base.weeks.at(-1);
  for (let week = step(base.weeks.at(-1), 7); week <= last; week = step(week, 7)) {
    const bodies = await Promise.all(field.slugs.map(s => s === lead && week === last ? newest : ask(s, week)));
    const fresh = bodies.flatMap((b, k) => b ? answersOf(b, week, field.slugs[k]) : []).map(a => ({ ...a, said: [] }));
    for (const { w, found } of find(field.words, fresh)) for (const { a } of found) fresh[a.i].said.push(w.id);
    rows.push(...fresh.map(({ slug, ai, said }) => ({ week, slug, ai, said }))); added.push({ week, answers: fresh.length });
  }
  const weeks = [...new Set(rows.map(r => r.week))].slice(-base.weeks.length);   // 답이 하나도 없는 주는 줄이 없어 저절로 빠진다
  const now = table(rows.filter(r => weeks.includes(r.week)), field.words.map(w => w.id));
  return { weeks, ...count(now), ...now, added };
}
