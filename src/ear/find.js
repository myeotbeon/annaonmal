// 받아 적은 글에서 나온 말을 찾는 순서를 한곳에 모았다. 듣기, 붙여 넣은 글, 견본, 정확도 시험이 모두 이 함수를 쓴다.
import { compile, scan } from './match.js';
import { Sense, pieces } from './sense.js';

/** 말 목록과 점수표로 찾는 함수를 만든다. 들린 차례대로 글을 넣으면 [{id, phrase, sure}]를 돌려준다.
 *  sure가 false면 비슷한 말만 들린 것이다. 점수표를 못 받았으면 낱말 규칙만 쓴다.
 *  written: 견적서나 문자처럼 글로 쓴 것. 잘못 받아 적을 일이 없으니 낱말 규칙에 걸리면 나온 말로 본다.
 *  표준약관처럼 이름을 대야 하는 말(named)은 점수가 높아도 낱말 규칙에 걸리지 않으면 비슷한 말로만 본다 */
export function finder(words, table, written = false) {
  const rules = compile(words, written), named = new Set(words.filter(w => w.named).map(w => w.id)), sense = table && new Sense(table, rules);
  if (!sense) return text => scan(text, rules).map(({ id, phrase }) => ({ id, phrase, sure: true }));
  return text => {
    const best = new Map(written ? scan(text, rules).map(h => [h.id, { ...h, sure: true, score: 99 }]) : []);
    for (const p of pieces(text)) for (const h of sense.feed(p)) if (!(best.get(h.id)?.score >= h.score)) best.set(h.id, h);
    return [...best.values()].map(({ id, phrase, sure }) => { const said = scan(phrase, rules).find(h => h.id === id)?.phrase; return { id, sure: sure && !(named.has(id) && !said), phrase: said || sense.core(phrase, id) }; });
  };
}
