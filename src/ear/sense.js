// 낱말을 쓰지 않고 풀어서 한 말을 알아챈다. 예: “뜯어낸 거 갖다 버리는 값은 누가 냅니까” → 철거와 폐기물
//
// 상담 말투 수천 줄로 가르친 선형 분류기다. 글을 두세 글자씩 겹쳐 자른 조각마다 말별 점수가 있고, 그 합이 문턱을 넘으면 그 말로 본다.
// 가르치는 순서는 scripts/learn에 있다. 여기서는 점수표를 읽어 더하기만 한다.
import { jamo, scan } from './match.js';
import { gist } from './gist.js';

const COUNT = /[0-9]+|[일이삼사오육칠팔구십백천만억]{1,8}(?=(원|평|년|일|주|개월|달|프로|퍼센트|층|시|월|등급))/g;
export const size = text => text.replace(/[^가-힣a-z0-9]/gi, '').length;
// 처음 여덟 토막에서는 토막 혼자 얻은 점수를 넉넉하게 봐준다. 혼자 툭 한 짧은 말은 이웃의 도움을 못 받아 점수가 낮다. 이웃에게 받은 점수까지 봐주면 이어지는 상담에서 엉뚱한 말이 걸리므로 그때는 문턱을 그대로 둔다
const EARLY = { pieces: 8, cut: .5, maybe: 1.5 };
const plain = text => text.toLowerCase().replace(/[^가-힣0-9a-z]/g, '').replace(COUNT, '0');

/** 글 조각: 글자 1~4개짜리와 자모 5~7개짜리(받아쓰기가 한두 글자 틀려도 남는 조각) */
export function grams(text) {
  const s = `^${plain(text)}$`, j = jamo(s), out = new Set();
  for (let n = 1; n <= 4; n++) for (let i = 0; i + n <= s.length; i++) out.add(s.slice(i, i + n));
  for (let n = 5; n <= 7; n++) for (let i = 0; i + n <= j.length; i++) out.add('~' + j.slice(i, i + n));
  return out;
}

/** 긴 글은 마흔 글자 안팎으로 나눠 본다. least: 이보다 짧은 토막은 버린다 */
export function pieces(text, least = 4) {
  const out = [];
  for (const part of text.replace(/([.?!…\n])\s*/g, '$1\0').split('\0')) {   // 뒤돌아보기 정규식은 iOS 16.3까지 파일을 통째로 못 읽게 한다
    let now = '';
    for (const w of part.split(/\s+/).filter(Boolean)) { if (now.length + w.length > 42) { out.push(now); now = ''; } now += (now && ' ') + w; }
    if (now) out.push(now);
  }
  return out.filter(p => size(p) >= least);
}

export class Sense {
  /** table: {ids, cut: 나왔다고 보는 문턱, maybe: 비슷한 말이 들렸다고 보는 문턱, near: 앞뒤 토막을 보는 폭과 몫, rule: 낱말 규칙에 걸렸을 때 더할 점수(말×말), bias:[], scale:[], grams:[글 조각 …], w: base64(int8, 조각×말), gist: {names:[뜻 묶음 …], scale:[], w}} */
  constructor(table, rules, eager = false, other = () => false) {   // other(말, 토막): 낱말은 같은데 그 말이 아닌 토막인가(content의 unless)
    Object.assign(this, table); this.rules = rules; this.eager = eager; this.other = other; this.fed = 0; this.at = new Map(table.grams.map((g, i) => [g, i])); this.past = [];
    const bytes = raw => Int8Array.from(atob(raw), c => c.charCodeAt(0) << 24 >> 24); this.w = bytes(table.w);
    if (table.gist) this.gist = { ...table.gist, w: bytes(table.gist.w), at: new Map(table.gist.names.map((g, i) => [g, i])) };
  }
  /** 토막 하나의 말별 점수 */
  scores(text) {
    const k = this.ids.length, sum = new Float32Array(k); let n = 0;
    for (const g of grams(text)) { const i = this.at.get(g); if (i === undefined) continue; n++; for (let c = 0; c < k; c++) sum[c] += this.w[i * k + c]; }
    const out = sum.map((v, c) => v * this.scale[c] / Math.sqrt(n || 1) + this.bias[c]);
    if (this.gist) for (const g of gist(text)) { const i = this.gist.at.get(g); if (i !== undefined) for (let c = 0; c < k; c++) out[c] += this.gist.w[i * k + c] * this.gist.scale[c]; }
    const hits = scan(text, this.rules).map(h => ({ ...h, c: this.ids.indexOf(h.id) }));
    for (const h of hits) this.rule[h.c].forEach((v, c) => out[c] += v);
    for (const h of hits) if (h.must) out[h.c] = Math.max(out[h.c], this.cut + .1);   // 그 말밖에 될 수 없는 표현은 점수가 모자라도 나온 말이다
    return out;
  }
  /** 토막을 차례로 넣으면 이번에 문턱을 넘은 말을 [{id, phrase, sure, score}]로 돌려준다. 묻고 답하는 말은 이어지므로 앞뒤 두 토막의 점수를 나눠 받는다. 그 말이 아닌 토막(other)은 점수를 주지도 받지도 않는다. 그대로 두면 바로 뒤의 진짜 대답이 그 토막에 가려 빠진다 */
  feed(phrase) {
    const { width, share, floor } = this.near, past = this.past, hits = [], early = this.eager && ++this.fed <= EARLY.pieces, over = (line, own, score) => score > this[line] || early && own > this[line] - EARLY[line];
    past.push({ phrase, s: this.scores(phrase).map((v, c) => this.other(this.ids[c], phrase) ? Math.min(v, floor) : v) }); if (past.length > 2 * width + 1) past.shift();
    for (let i = Math.max(0, past.length - 1 - width); i < past.length; i++) this.ids.forEach((id, c) => {
      let best = floor, from = i; for (let j = Math.max(0, i - width); j <= Math.min(past.length - 1, i + width); j++) if (j !== i && past[j].s[c] > best) { best = past[j].s[c]; if (best > past[i].s[c]) from = j; }
      const own = past[i].s[c], score = own + share * (best - floor); if (over('maybe', own, score)) hits.push({ id, phrase: past[from].phrase, sure: over('cut', own, score), score });   // 보여 줄 말은 이웃 가운데 가장 또렷한 토막
    });
    return hits;
  }
  /** 그 말로 들린 어절만 남긴다(화면에 밑줄로 보여 줄 부분) */
  core(phrase, id) {
    const c = this.ids.indexOf(id), full = this.scores(phrase)[c], near = w => this.scores(w.join(' '))[c] > full - .7; let words = phrase.split(' ');
    while (words.length > 2 && near(words.slice(1))) words = words.slice(1);
    while (words.length > 2 && near(words.slice(0, -1))) words = words.slice(0, -1);
    return words.join(' ').replace(/[.?!,…]+$/, '');
  }
}
