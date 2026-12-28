// 받아 적은 글에서 나온 말을 찾는 순서를 한곳에 모았다. 듣기, 붙여 넣은 글, 예시 상담, 정확도 시험이 모두 이 함수를 쓴다.
import { compile, scan } from './match.js';
import { Sense, pieces, size } from './sense.js';

/** 화면의 말을 그대로 읽거나 짧게 물었나(‘유효 기간은요?’). 그 말뿐인 짧은 토막이면 점수가 낮아도 나온 말이다.
 *  말마다 앞뒤로 아홉 글자까지만 봐준다. ‘여권 유효기간이 다 돼서 구청에 들렀어요’처럼 다른 이야기에 섞인 말은 점수표에 맡긴다.
 *  똑같은 말부터 찾고, 남은 글에서는 자모 다섯에 하나까지 틀린 것도 본다(한 번에 둘을 묻기도 한다). 셋에 하나까지 틀린 것(‘국가세는요?’)은 닮은 말이 하나뿐일 때만 비슷한 말로 적는다 */
export function reader(words, written) {
  const names = words.map(w => ({ id: w.id, say: [[w.word, w.aloud].filter(Boolean).join('|')] })), long = new Map(words.map(w => [w.id, size(w.word)]));
  const steps = (written ? [0] : [0, .1, .2, .35]).map(miss => ({ miss, rules: compile(names, miss) })), rest = (piece, hits) => size(piece) - hits.reduce((n, h) => n + long.get(h.id), 0);
  return piece => {
    if (size(piece) > 60) return [];
    let left = piece, all = [], got = [];
    for (const { miss, rules } of steps) {
      const hits = scan(left, rules).filter(h => !all.some(x => x.id === h.id)); if (!hits.length) continue;
      if (miss > .3) return all.length ? got : hits.length === 1 && rest(piece, hits) <= 4 ? [{ ...hits[0], sure: false }] : [];
      const both = all.length > 0; all = [...all, ...hits.map(h => ({ ...h, sure: true }))]; for (const h of hits) left = left.replace(h.phrase, '|');
      if (rest(piece, all) <= (both ? 9 : 9 * all.length)) got = all;   // 둘째 말을 어림으로 찾았으면 남는 글자를 더 적게 봐준다
    }
    return got;
  };
}

/** 점수표에 함께 실린 표현(must)을 말 목록에 더한다. 수백 가지라 어림 찾기를 하면 엉뚱한 줄이 걸린다.
 *  글자가 똑같을 때만 그 말로 본다. 소리만 같은 것까지 보면 ‘인건비가 세서’가 ‘비가 새’로 들린다 */
export const sure = (words, must = {}) => words.map(w => must[w.id] ? { ...w, must: [...(w.must || []), ...must[w.id].map(same)] } : w);
const same = rule => { const sides = [rule].flat().map(t => t.replace(/[^가-힣0-9a-z|]/g, '').split('|')), near = (far, [a, b]) => b ? `${a}.{0,${far}}${b}|${b}.{0,${far}}${a}` : a; return { re: near(30, sides.map(t => `(${t.join('|')})`)) }; };

/** 말 목록과 점수표로 찾는 함수를 만든다. 들린 차례대로 글을 넣으면 [{id, phrase, sure}]를 돌려준다.
 *  sure가 false면 비슷한 말만 들린 것이다. 점수표를 못 받았으면 낱말 규칙만 쓴다.
 *  written: 견적서나 문자처럼 글로 쓴 것. 잘못 받아 적을 일이 없으니 낱말 규칙에 걸리거나 화면의 말이 그대로 있으면 나온 말로 보고, 점수만 넘은 말은 비슷한 말로만 본다.
 *  표준약관처럼 이름을 대야 하는 말(named)은 점수가 높아도 낱말 규칙에 걸리지 않으면 비슷한 말로만 본다.
 *  unless에 걸린 문장은 그 말을 찾을 때만 뺀다. ‘배관 사진 보내 주시면 견적 내 드릴게요’는 ‘덮기 전 사진’이 아니다 */
export function finder(words, table, written = false) {
  const rules = compile(sure(words, table?.must), written ? 0 : undefined), named = new Set(words.filter(w => w.named).map(w => w.id));
  const off = new Map(words.filter(w => w.unless).map(w => [w.id, new RegExp(w.unless.re || w.unless.source)])), other = (id, p) => !!off.get(id)?.test(p.toLowerCase().replace(/[^가-힣0-9a-z]/g, ''));
  const sense = table && new Sense(table, rules, !written, other), read = reader(words, written);
  const spot = text => text.split(/\n+|[.?!…]+\s+/).flatMap(row => scan(row, rules.filter(r => !other(r.id, row)))).filter((h, i, all) => all.findIndex(x => x.id === h.id) === i);
  if (!sense) return text => spot(text).map(({ id, phrase }) => ({ id, phrase, sure: true }));
  return text => {
    const best = new Map(written ? spot(text).map(h => [h.id, { ...h, sure: true, score: 99 }]) : []);
    for (const p of pieces(text, 2)) for (const h of [...(size(p) > 3 ? sense.feed(p) : []), ...read(p).map(h => ({ ...h, phrase: p, score: h.sure ? 50 : -9, read: true }))]) if (!other(h.id, h.phrase) && !(best.get(h.id)?.score >= h.score)) best.set(h.id, h);
    return [...best.values()].map(({ id, phrase, sure, read }) => { const said = scan(phrase, rules).find(h => h.id === id)?.phrase; return { id, sure: sure && !!(said || !(named.has(id) || written && !read)), phrase: said || sense.core(phrase, id) }; });
  };
}
