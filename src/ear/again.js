// 되묻기. 첫소리가 뭉개지면 받아쓰기 모델은 ‘부가세’를 ‘국가세’로, ‘보증보험’을 ‘모든 보험’으로 적는다.
// 적은 글에 화면의 말과 닮은 토막이 있으면, 방금 그 소리를 화면의 말로 적어도 그럴듯한지 같은 모델에 한 번 더 묻는다.
// 글자가 아니라 소리로 견주므로 정말로 다른 말을 했으면 그대로 둔다.
import { jamo } from './match.js';

const NEAR = .42;   // 긴 말 속에서는 자모 열 가운데 넷까지 달라도 닮은 토막으로 본다
const WHOLE = .7;   // 짧은 말은 통째로 견주고 일곱까지 봐준다. 첫소리부터 틀리면 글자가 거의 안 남는다(‘처갓집은요?’는 ‘허가증은요?’였다)
const LOSS = 3;     // 그럴듯함(로그 확률)이 이만큼 낮아지는 데까지는 화면의 말로 고친다
const OFTEN = .5;   // 업종에서 자주 쓰는 낱말(‘위약금’, ‘잔금’)은 두세 글자라 절반까지 다른 토막도 본다
const ASKS = 5;     // 한 차례에 소리로 확인하는 글의 수. 폰이 말을 못 따라가지 않게 한다
const LONG = 2.2;   // 긴 말 속에는 닮은 토막이 많다. 두 글자 낱말(‘가면’과 ‘감염’)과, 고치면 바로 지워지는 화면의 말은 덜 봐준다
const ALONE = 6;    // 그 말만 짧게 했으면 더 봐준다. 화면의 말을 읽고 있기 쉽다. 상담 녹음의 다른 짧은 대답은 모두 23 넘게 낮았다

const bare = text => text.toLowerCase().replace(/[^가-힣0-9a-z]/g, '');
/** 되물어 볼 말: 화면의 말 [{word, aloud}]과 이 업종 상담에서 자주 쓰는 낱말(글자 그대로) */
export const asks = field => [...field.words.map(({ word, aloud }) => ({ word, aloud })), ...(field.often?.split('|') || [])];
/** 되물어 볼 말을 풀어 둔다. 화면의 말은 한글로만 된 세 글자부터(두 글자는 닮은 말이 너무 많다).
 *  said: 그 말을 적는 꼴마다 낱말로 나눈 것. 글에 이 낱말이 모두 있으면 이미 나온 말이다(‘PT 없는 날’, ‘선생님은 자격증’) */
export const wanted = words => words.flatMap(w => {
  if (typeof w === 'string') { const s = bare(w), j = jamo(s); return [{ word: w, said: [[s]], s, j, slack: Math.floor(j.length * OFTEN), often: true }]; }
  const forms = [w.word, ...(w.aloud || '').split('|')].filter(Boolean), said = forms.map(t => t.split(' ').map(bare).filter(Boolean));
  return forms.filter(t => /^[가-힣 ]+$/.test(t) && bare(t).length > 2).map(word => { const s = bare(word), j = jamo(s); return { word, said, s, j, slack: Math.floor(j.length * NEAR) }; });
});

/** 짧게 물은 말에서 끝의 ‘…은요?’를 뗀다 */
const short = text => text.replace(/([은는]요)?[\s.,?!]*$/, '');

/** 자모 몇 개가 다른가 */
function far(a, b) {
  let last = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) { const row = [i]; for (let k = 1; k <= b.length; k++) row.push(Math.min(last[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1), last[k] + 1, row[k - 1] + 1)); last = row; }
  return last[b.length];
}

/** 글에서 화면의 말과 닮은 자리를 찾는다 → [{word, from, to, rest: 그 자리를 뺀 글자 수}] */
export function near(text, words) {
  const at = [], s = [...text].map((ch, i) => bare(ch) && (at.push(i), bare(ch))).join(''), taken = words.flatMap(w => { const i = s.indexOf(w.s); return i < 0 ? [] : [[i, i + w.s.length]]; }), out = [], ends = [];
  at.forEach((p, i) => ends.push(i ? ends[i - 1] + /[.?!]/.test(text.slice(at[i - 1], p)) : 0));   // 그 글자 앞에서 끝난 문장의 수
  const left = words.filter(w => !w.said.some(parts => parts.every(p => s.includes(p)))), close = (a, b) => a.d - b.d;
  for (const w of left) {
    let best = null;
    for (const n of [w.s.length, w.s.length - 1, w.s.length + 1]) if (n > 1) for (let i = 0; i + n <= s.length; i++) {
      if (ends[i] < ends[i + n - 1] || taken.some(([a, b]) => i < b && a < i + n)) continue;   // 두 문장에 걸친 토막과 이미 제대로 적힌 말은 건드리지 않는다
      const d = far(jamo(s.slice(i, i + n)), w.j); if (d <= w.slack && (!best || d < best.d)) best = { d, i, n };
    }
    if (best) out.push({ word: w.word, from: at[best.i], to: at[best.i + best.n - 1] + 1, rest: s.length - best.n, d: best.d / w.j.length, often: w.often });
  }
  const own = left.filter(w => !w.often), list = [...out.filter(x => !x.often).sort(close).slice(0, 3), ...out.filter(x => x.often)], body = short(text), j = jamo(bare(body));
  if (own.length < words.filter(w => !w.often).length || !j || bare(body).length > 10) return list;
  return [...list, ...own.map(w => ({ word: w.word, from: 0, to: body.length, rest: 0, d: far(j, w.j) / Math.max(j.length, w.j.length) })).filter(x => x.d <= WHOLE).sort(close).slice(0, 8)];
}

/** 낱말을 갈아 끼운다. 받침이 달라지면 뒤에 붙은 조사도 맞춘다(‘약과는’ → ‘약관은’) */
function swap(text, { word, from, to }) {
  const pair = ['은는', '이가', '을를', '과와'].find(p => p.includes(text[to] || ' ')), end = (word.charCodeAt(word.length - 1) - 0xAC00) % 28 ? 0 : 1;
  return text.slice(0, from) + word + (pair ? pair[end] + text.slice(to + 1) : text.slice(to));
}

/** ear.odds(글)은 이 소리를 그 글로 적는 그럴듯함 { ids: 조각 번호, at(i, id): i번째 자리에 그 조각이 올 로그 확률 }, ear.cut(글)은 조각 번호. 고친 글을 돌려준다 */
export async function again(text, words, ear, now) {   // now: 그 글을 받아 적으며 이미 잰 것. 없으면 잰다
  const sum = ({ ids, at }, from, to = ids.length) => { let n = 0; for (let i = from; i < to; i++) n += at(i, ids[i]); return n; };
  for (let turn = 0, list; turn < 3 && (list = near(text, words)).length; turn++) {
    now ??= await ear.odds(text); const asks = new Map(), last = now.ids.length - 1, end = Math.max(-1, sum(now, last)); let best = null;   // end: 말이 중간에 잘리면 끝 표시만 어색해진다. 그 탓에 엉뚱한 말이 이기지 않게 덜 셈한다
    for (const spot of list) {
      const next = swap(text, spot), ids = ear.cut(next), allow = words.some(w => !w.often && w.s === bare(short(next))) ? ALONE : spot.rest > 25 && !(spot.often && bare(spot.word).length > 2) ? LONG : spot.often || spot.rest > 9 ? LOSS : ALONE;
      let k = 0; while (k < ids.length && ids[k] === now.ids[k]) k++; if (k === ids.length) continue;
      // 갈라지는 첫 조각이 얼마나 그럴듯한지는 앞에서 잰 것에 이미 들어 있다. 거기서 벌써 지는 글은 묻지 않는다
      const hope = now.at(k, ids[k]) - sum(now, k, ear.cut(text.slice(0, spot.to)).length - 1) + allow + 1; if (hope > 0 && !(asks.get(next)?.hope >= hope)) asks.set(next, { next, k, allow, hope, lost: sum(now, k, last) + end });
    }
    for (const a of [...asks.values()].sort((x, y) => y.hope - x.hope).slice(0, ASKS)) {
      const then = await ear.odds(a.next), gain = sum(then, a.k) - a.lost; if (gain + a.allow > 0 && !(best?.gain >= gain)) best = { gain, then, next: a.next };
    }
    if (!best) break; text = best.next; now = best.then;
  }
  return text;
}
