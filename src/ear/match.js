// 받아 적은 글에서 어떤 말이 나왔는지 찾는다. 브라우저, 검사 스크립트, 붙여 넣은 글이 모두 이 파일을 쓴다.
//
// 규칙은 세 가지다. 'A|B'는 이 가운데 하나, ['A|B', 'C|D']는 가까이 함께(그 가운데 한 칸은 정규식이어도 된다), 정규식은 띄어쓰기를 뺀 글에서 그대로 찾기.
// 말마다 규칙을 두 칸에 적는다. must는 그 말밖에 될 수 없는 표현(‘위약금’)이라 걸리면 끝이고, say는 점수표(sense.js)와 함께 본다.
// 띄어쓰기는 무시하고, 네 글자가 넘는 표현은 자모 몇 개가 틀려도 같은 말로 본다(잘못 받아 적는 일이 잦아서).
const NEAR = 34;  // '가까이'의 폭(띄어쓰기를 뺀 글자 수)

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
export function jamo(text) {
  let out = '';
  for (const ch of text) {
    const n = ch.charCodeAt(0) - 0xAC00;
    out += n < 0 || n > 11171 ? ch : CHO[Math.floor(n / 588)] + JUNG[Math.floor(n % 588 / 28)] + JONG[n % 28].trim();
  }
  return out;
}

// 소리가 같으면 같은 말이다. 받아쓰기는 ‘부가세’를 ‘북아세’로, ‘직영팀’을 ‘지경팀’으로, ‘덮기’를 ‘덥기’로 적기도 한다
const VOWEL = { ㅐ: 'ㅔ', ㅒ: 'ㅔ', ㅖ: 'ㅔ', ㅙ: 'ㅚ', ㅞ: 'ㅚ' };
const NEXT = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹ', ㅄ: 'ㅂㅅ', ㅎ: '' };   // 뒤 글자로 넘어가 나는 소리
const STOP = { ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄳ: 'ㄱ', ㄺ: 'ㄱ', ㄵ: 'ㄴ', ㄶ: 'ㄴ', ㅌ: 'ㄷ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅎ: 'ㄷ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㅀ: 'ㄹ', ㄻ: 'ㅁ', ㅍ: 'ㅂ', ㅄ: 'ㅂ', ㄿ: 'ㅂ' };   // 받침으로 멎는 소리
/** 글자를 나는 소리대로 푼다 → {seq: 소리, owner: 소리마다 몇째 글자에서 나왔나} */
export function sound(text) {
  const all = [...text].map(ch => { const [a, b, c = ''] = jamo(ch); return b ? { a, b, c } : { a }; }), seq = [], owner = [];
  all.forEach(({ a, b, c }, i) => { for (const x of [a === 'ㅇ' ? '' : a, VOWEL[b] || b || '', all[i + 1]?.a === 'ㅇ' && c !== 'ㅇ' ? NEXT[c] ?? c : STOP[c] || c || ''].join('')) { seq.push(x); owner.push(i); } });
  return { seq: seq.join(''), owner };
}
/** 소리로 찾은 자리를 글자 자리로 바꾼다. 글자 한가운데서 시작하거나 끝나면 다른 말이다(‘계약’ 속의 ‘예약’) */
const whole = ({ owner }, i, e) => owner[i] !== owner[i - 1] && owner[e - 1] !== owner[e] ? [owner[i], owner[e - 1] + 1] : null;

const bare = text => text.toLowerCase().replace(/[^가-힣0-9a-z]/g, '');

/** 띄어쓰기와 문장 부호를 빼고, 뺀 글자마다 원래 자리를 적어 둔다 */
function squeeze(text) {
  let s = ''; const at = [];
  [...text.toLowerCase()].forEach((ch, i) => { if (/[가-힣0-9a-z]/.test(ch)) { s += ch; at.push(i); } });
  return { s, at, source: [...text] };
}

/** miss: 틀려도 되는 자모의 몫. 0이면 글자가 똑같아야 한다(글로 쓴 것을 볼 때). 비워 두면 네 글자는 하나, 다섯 글자부터는 둘까지 봐준다 */
export function compile(words, miss) {
  return words.map(w => ({
    id: w.id,
    rules: [...(w.must || []), ...w.say].map((rule, i) => ({ must: i < (w.must?.length || 0), ...(rule instanceof RegExp || rule.re ? { re: regex(rule.source || rule.re) }
      : { groups: [rule].flat().map(group => group.split ? group.split('|').map(t => term(t, miss)) : [{ re: regex(group.source || group.re) }]) }) }))
  }));
}
/** 뒤돌아보기(?<!)를 모르는 옛 브라우저에서는 그 규칙만 건너뛴다 */
function regex(source) { try { return new RegExp(source, 'g'); } catch { return /(?!)/g; } }
function term(t, miss) {
  const s = bare(t), j = jamo(s), slack = s.length < 4 && !(miss > .3) ? 0 : miss !== undefined ? Math.floor(j.length * miss) : s.length > 4 ? 2 : 1, n = Math.ceil(j.length / (slack + 1));
  return { s, j, slack, heard: miss === 0 || s.length < 2 ? '' : sound(s).seq, parts: Array.from({ length: slack + 1 }, (_, i) => j.slice(i * n, i * n + n)).filter(Boolean) };
}

/** 표현 하나가 나온 자리 [[처음, 끝], …] */
function find(text, letters, term) {
  if (term.re) return [...text.matchAll(term.re)].map(m => [m.index, m.index + m[0].length]);
  const out = [];
  for (let i = text.indexOf(term.s); i >= 0; i = text.indexOf(term.s, i + 1)) out.push([i, i + term.s.length]);
  if (!out.length && term.heard) for (let i = letters.heard.seq.indexOf(term.heard); i >= 0; i = letters.heard.seq.indexOf(term.heard, i + 1)) { const at = whole(letters.heard, i, i + term.heard.length); if (at) out.push(at); }
  if (out.length || !term.slack) return out;
  if (!term.parts.some(p => letters.seq.includes(p))) return out;   // 자모가 두 개까지 틀려도 셋으로 나눈 조각 하나는 그대로 남는다. 하나도 없으면 세지 않는다
  // 자모 단위 어림 찾기: 글 어디에서 시작해도 되는 편집 거리
  const { j, slack } = term, { seq, owner } = letters;
  let prev = Array.from({ length: j.length + 1 }, (_, k) => k), from = Array(j.length + 1).fill(0);
  for (let i = 1; i <= seq.length; i++) {
    const row = [0], src = [i];
    for (let k = 1; k <= j.length; k++) {
      const swap = prev[k - 1] + (seq[i - 1] === j[k - 1] ? 0 : 1), drop = prev[k] + 1, add = row[k - 1] + 1;
      const best = Math.min(swap, drop, add); row.push(best);
      src.push(best === swap ? (k === 1 ? i - 1 : from[k - 1]) : best === drop ? from[k] : src[k - 1]);
    }
    if (row[j.length] <= slack) out.push([owner[Math.min(src[j.length], seq.length - 1)], owner[i - 1] + 1]);
    prev = row; from = src;
  }
  return out.slice(0, 3);
}

/** 글에서 나온 말을 모두 찾는다 → [{id, phrase, must}] */
export function scan(text, compiled) {
  const { s, at, source } = squeeze(text);
  if (!s) return [];
  const letters = { seq: '', owner: [], heard: sound(s) };
  [...s].forEach((ch, i) => { for (const j of jamo(ch)) { letters.seq += j; letters.owner.push(i); } });
  const found = [];
  for (const { id, rules } of compiled) {
    let hit = null, sure = false;
    for (const { re, groups, must } of rules) {
      if (re) { re.lastIndex = 0; const m = re.exec(s); if (m) hit = [m.index, m.index + m[0].length]; }
      else {
        const spots = groups.map(g => g.flatMap(t => find(s, letters, t)));
        if (spots.every(x => x.length)) hit = spots.length === 1 ? spots[0].sort((a, b) => a[0] - b[0])[0] : together(spots);
      }
      if (hit) { sure = must; break; }
    }
    if (hit) found.push({ id, phrase: quote(source, at[hit[0]], at[hit[1] - 1] + 1), at: hit[0], must: sure });
  }
  return found.sort((a, b) => a.at - b.at);
}

function together(spots) {
  let best = null;
  const walk = (i, lo, hi) => {
    if (hi - lo > NEAR) return;
    if (i === spots.length) { if (!best || hi - lo < best[1] - best[0]) best = [lo, hi]; return; }
    for (const [a, b] of spots[i]) walk(i + 1, Math.min(lo, a), Math.max(hi, b));
  };
  for (const [a, b] of spots[0]) walk(1, a, b);
  return best;
}

/** 걸린 자리의 앞뒤 어절까지 붙여 짧게 옮긴다 */
function quote(source, from, to) {
  const stop = i => /[\s.?!,]/.test(source[i]) && !(/[.,]/.test(source[i]) && /\d/.test(source[i - 1] || '') && /\d/.test(source[i + 1] || ''));   // 숫자 사이의 쉼표와 점은 끊는 자리가 아니다
  while (from > 0 && !stop(from - 1)) from--;
  while (to < source.length && !stop(to)) to++;
  let words = 0;
  while (to < source.length && words < 1 && !/[.?!]/.test(source[to])) { if (/\s/.test(source[to]) && to + 1 < source.length) words++; to++; while (words < 1 && to < source.length && !/\s/.test(source[to]) && !/[.?!]/.test(source[to])) to++; }
  return source.slice(from, to).join('').trim().replace(/[,\s]+$/, '');
}
