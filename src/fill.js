// 계약서 문장의 빈칸을 채운다. content에 적어 둔 ‘(    )’와 ‘(업체 / 고객)’을 칸으로 읽고, 적은 값을 넣어 문장을 다시 쓴다.
// 화면을 모르는 함수만 둔다. 칸을 그리는 일은 app.js가 한다. 값은 { 칸 번호: 적은 글 } 꼴이고, 안 적은 칸은 종이 계약서처럼 괄호로 남는다.
const UNITS = ['%', '원', '회', '일', '명', '시간', '시', '년', '박', '톤', '대', '번', 'km', '인분'], NUM = /^[\d.,\s]+$/, DAY = /^\d{4}-\d\d-\d\d/;
const close = s => { let depth = 0, i = 0; for (; i < s.length; i++) if (s[i] === '(') depth++; else if (s[i] === ')' && !--depth) break; return i; };   // 여는 괄호로 시작하는 글에서 짝이 되는 닫는 괄호의 자리

/** 문장을 글과 칸으로 나눈다. 칸의 kind는 num, money, date, when(월·일·시), text, pick 가운데 하나다. pick의 갈래(options)는 그 안에 또 칸을 가질 수 있다 */
export function parts(text) {
  const out = []; let rest = text, plain = '', n = 0;
  const put = (gap, long) => { if (plain) out.push(plain); plain = ''; out.push({ i: n++, raw: rest.slice(0, long), ...gap }); rest = rest.slice(long); };
  while (rest) {
    const at = rest.indexOf('('); if (at < 0) { plain += rest; break; }
    plain += rest.slice(0, at); rest = rest.slice(at);
    const end = close(rest), inner = rest.slice(1, end), next = rest.slice(end + 1);
    if (!inner.trim()) {
      const date = /^\(\s+\)년 \(\s+\)월 \(\s+\)일/.exec(rest), when = /^\(\s+\)월 \(\s+\)일 \(\s+\)시/.exec(rest), unit = UNITS.filter(u => next.startsWith(u)).sort((a, b) => b.length - a.length)[0] || '';
      const limit = unit && new RegExp(`^${unit}\\((\\d+)${unit} (이하|이상)`).exec(next);
      if (date || when) put({ kind: date ? 'date' : 'when', unit: '' }, (date || when)[0].length);
      else put({ kind: unit === '원' ? 'money' : unit ? 'num' : 'text', unit, room: inner.length, wrap: /\S$/.test(plain), ...(limit && { limit: { n: +limit[1], how: limit[2] } }) }, end + 1);
    } else if (/ \/(\s|$)/.test(inner)) {
      const i = n; put({ kind: 'pick', unit: '' }, end + 1);
      out.at(-1).options = inner.split(/\s*\/\s*/).map(t => { const own = parts(t || '(        )').map(p => typeof p === 'string' ? p : { ...p, i: p.i + n }); n += own.filter(p => typeof p !== 'string').length; return { name: t || '직접 쓰기', own }; });
    } else { plain += rest.slice(0, end + 1); rest = next; }   // 한도나 설명을 적은 괄호는 글이다
  }
  if (plain) out.push(plain); return out;
}
const chosen = (pick, values) => pick.options.find(o => o.name === values[pick.i]);
/** 채울 칸을 차례로 편다. 고르는 칸은 고른 갈래에 든 칸까지만 넣는다 */
export const gaps = (text, values = {}) => parts(text).flatMap(p => typeof p === 'string' ? [] : p.kind === 'pick' ? [p, ...(chosen(p, values)?.own || []).filter(o => typeof o !== 'string')] : [p]);
/** 고르지 않은 갈래에 든 것까지 칸 전부 */
export const slots = text => parts(text).flatMap(p => typeof p === 'string' ? [] : p.kind === 'pick' ? [p, ...p.options.flatMap(o => o.own.filter(x => typeof x !== 'string'))] : [p]);
const given = (gap, values) => gap.kind === 'pick' ? !!chosen(gap, values) : !!String(values[gap.i] ?? '').trim();
/** 아직 비어 있는 칸의 수 */
export const empty = (text, values = {}) => gaps(text, values).filter(g => !given(g, values)).length;

/** 칸 앞뒤의 말까지 적었으면 뺀다: 밤+‘밤 10시’, 하루+‘하루 10만원’, ‘전날 밤 9시까지’+까지, ‘24시간 전’+전까지, ‘3일 이내’+안에. 그대로 두면 ‘밤 밤’, ‘까지까지’가 된다 */
const TAIL = { 전까지: /\s*전(까지)?$/, 까지: /\s*까지$/, 부터: /\s*부터$/, 이상: /\s*이상$/, 안에: /\s*(안에|이내)$/ };
const plain = (gap, value, prev, next) => {
  const head = typeof prev === 'string' && /\S+(?=\s*$)/.exec(prev)?.[0], all = String(value).trim(), v = head && all.startsWith(head + ' ') ? all.slice(head.length).trim() : all, tail = typeof next === 'string' && /^\s*(전까지|까지|부터|이상|안에)/.exec(next.slice((gap.unit || '').length));
  return tail && v.replace(TAIL[tail[1]], '') || v;
};
/** 칸에 적은 글을 문장에 넣을 꼴로: 3000000 → 3,000,000, 2027-01-15 → 2027년 1월 15일. 단위까지 적었으면 겹치지 않게 뺀다. 날짜 칸에 날짜가 아닌 것이 남아 있으면(문장의 칸 차례가 나중에 바뀐 때) 적힌 대로 둔다 */
export function tidy(gap, value) {
  let v = String(value).replace(/\s+/g, ' ').trim();
  if (gap.kind === 'date' && DAY.test(v)) { const [y, m, d] = v.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; }
  if (gap.kind === 'when' && DAY.test(v) && v.includes('T')) { const [day, time] = v.split('T'), [, m, d] = day.split('-').map(Number), [h, min] = time.split(':').map(Number); return `${m}월 ${d}일 ${h}시${min ? ` ${min}분` : ''}`; }
  if (gap.unit && v.endsWith(gap.unit) && v !== gap.unit) v = v.slice(0, -gap.unit.length).trim();
  return gap.kind === 'money' && NUM.test(v) ? v.replace(/[,\s]/g, '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',') : v;
}
/** 금액을 읽는 꼴로: 23500000 → 2,350만 원, 25000 → 2만 5,000원. 숫자가 아니면 빈 글. 0이 몇 개인지 세지 않고 알아보게 한다 */
export function money(value) {
  const digits = String(value ?? '').replace(/[,\s원]/g, ''), out = []; let n = /^\d{1,15}$/.test(digits) ? +digits : 0;
  for (const [unit, name] of [[1e12, '조'], [1e8, '억'], [1e4, '만'], [1, '']]) { const k = Math.floor(n / unit); n %= unit; if (k) out.push(String(k).replace(/\B(?=(\d{3})+$)/g, ',') + name); }
  return out.length ? out.join(' ') + (/\d$/.test(out.at(-1)) ? '원' : ' 원') : '';
}
// 수로 끝나는 글: 30, 3백만, 삼십, 열두, 서너. 마지막 낱말이 통째로 수여야 한다. ‘무제한’의 한, ‘매일’의 일, ‘6개월만’의 만은 수가 아니다. PART: 3분의 1, 1/3, 19:30은 수로 끝나도 단위를 붙이지 않는다
const COUNT = /[\d.,]$|\d\s?[십백천만억]+$|(?:^|[\s~+·,-])(?:(?:[일이삼사오육칠팔구]?[십백천만억])*[일이삼사오육칠팔구]?|(?:열|스물|서른|마흔|쉰)?(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉)|한두|두세|서너|너댓|네댓|너덧|대여섯|여러|몇|열|스무|서른|마흔|쉰)$/, PART = /분의\s*\S+$|\d\s*\/\s*\d+$|\d:\d\d$/;
/** 칸의 단위와 다른 말로 적었나: 햇수 칸의 ‘6개월’, 날수 칸의 ‘한 달’, 시간 칸의 ‘30분’, 금액 칸의 ‘무료’. 그러면 뒤의 단위를 뺀다. ‘한 달일’이라고 적히면 안 된다 */
const worded = (gap, value) => { const v = String(value).trim(); return !!gap.unit && !v.endsWith(gap.unit) && (!COUNT.test(v) || PART.test(v)); };
const PER = { 개월: 12, 달: 12, 주: 52, 일: 365 };
/** 햇수 칸에 적은 기간을 모두 해로 읽는다: ‘반년 정도’ → [.5], ‘1년 6개월’ → [1.5], ‘6개월~1년’ → [.5, 1] */
const years = v => [...v.replace(/반\s*년/g, '0.5년').replace(/(^|[^가-힣])([일이삼사오육칠팔구])(?=\s*(?:년|개월))/g, (_, a, c) => a + ('일이삼사오육칠팔구'.indexOf(c) + 1)).replace(/([\d.]+)\s*[~∼-]\s*(?=[\d.]+\s*(년|개월|달|주|일))/g, '$1$2 ')
  .matchAll(/(?:([\d.]+)\s*년\s*)?([\d.]+)\s*(개월|달|주|일)|([\d.]+)/g)].map(m => m[4] ? +m[4] : (+m[1] || 0) + m[2] / PER[m[3]]);
/** 비율 칸에 적은 비율: ‘약 20%’ → [20], ‘10~20’ → [10, 20]. 금액이나 ‘계약금의 20%’는 견줄 수 없다 */
const rates = v => (/계약금/.test(v) ? [] : v.match(/[\d.]+(?=\s*(?:[~∼-]\s*[\d.]+\s*)?(?:%|프로|퍼센트))/g) || (/[원만억]/.test(v) ? [] : v.match(/[\d.]+/g)) || []).map(Number);
export const rate = value => { const all = rates(String(value ?? '')); return all.length === 1 ? all[0] : NaN; };
/** 표준계약서가 정한 한도를 벗어났으면 그 한도를 돌려준다: { n: 10, how: '이하' }. 범위로 적었으면 불리한 쪽을 본다. ‘2년(유리 1년)’의 유리는 한도가 따로라 견주지 않는다 */
export function over(gap, value) { const { n, how } = gap.limit || {}, v = String(value).replace(/,/g, ''), all = !n ? [] : gap.unit === '년' ? years(v.replace(/\([^()]*\)|유리.*$/g, '')) : rates(v); return all.length && (how === '이하' ? Math.max(...all) > n : Math.min(...all) < n) ? gap.limit : null; }

// 받침: 한글은 글자에서, 숫자는 읽는 소리에서 안다(3은 ‘삼’). 영문처럼 모르는 것은 content에 적힌 대로 둔다
const last = v => { const s = v.replace(/\s*\([^()]*\)$/, '') || v, c = s.at(-1), n = s.charCodeAt(s.length - 1) - 0xAC00; return n >= 0 && n < 11172 ? n % 28 : c === '%' ? 0 : /\d/.test(c) ? [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][+c] : -1; };   // ‘10%로’, ‘생화(국화)로’
const PAIRS = [['이', '가'], ['을', '를'], ['은', '는'], ['과', '와']];
/** 칸 뒤에 오는 글을 값에 맞춘다: 조사를 고르고, 한도를 지켰으면 ‘(10% 이하)’를 뺀다. 업체에 보낼 글(sent)에서는 한도를 벗어났어도 뺀다. ‘20%(10% 이하)’라고 보내면 앞뒤가 안 맞는다 */
export function follow(next, gap, value, sent) {
  if (gap.free) next = next.replace(new RegExp(`^${gap.unit}(?:\\((\\d+${gap.unit} (?:이상|이하))(\\)|, ))?`), (m, limit, end) => !limit ? '' : over(gap, value) && !sent ? `(${limit}${end}` : end === ')' ? '' : '(');
  else if (gap.limit) return over(gap, value) && !sent ? next : next.replace(new RegExp(`^(${gap.unit})\\(${gap.limit.n}${gap.unit} ${gap.limit.how}(?:\\)|, )`), (m, u) => m.endsWith(')') ? u : u + '(');
  if (gap.wrap || gap.unit && !gap.free) return next;
  const end = last(value); if (end < 0) return next;
  for (const [a, b] of PAIRS) { const m = new RegExp(`^(?:${a}\\(${b}\\)|[${a}${b}](?=[\\s,]))`).exec(next); if (m) return (end ? a : b) + next.slice(m[0].length); }
  return next.replace(/^(?:으로|로)(?=[\s,])/, end && end !== 8 ? '으로' : '로');
}
/** 채운 문장을 글과 칸의 차례로. 글은 앞 칸의 값에 맞춘 것이고, 칸의 shown은 문장에 들어갈 꼴이다. 화면은 이 차례대로 칸을 그린다 */
export function compose(text, values = {}, sent = false) {
  const run = list => { let from = null; return list.map((p, i) => {
    if (typeof p === 'string') { const s = from ? follow(p, ...from, sent) : p; from = null; return s; }
    if (p.kind === 'pick') { const options = p.options.map(o => ({ name: o.name, own: run(o.own) })), on = options.find(o => o.name === values[p.i]), shown = on ? join(on.own) : p.raw; from = on && !/[)\s]$/.test(shown) ? [p, shown] : null; return { ...p, options, on, shown }; }
    const own = given(p, values) ? plain(p, values[p.i], list[i - 1], list[i + 1]) : '', v = own && tidy(p, own), free = !!v && worded(p, own); from = v ? [{ ...p, free }, v] : null; return { ...p, free, shown: !v ? p.raw : p.wrap ? `(${v})` : v };
  }); };
  return run(parts(text));
}
const join = list => list.map(p => typeof p === 'string' ? p : p.shown).join('');
/** 짧게 적을 때의 칸: 금액은 읽는 꼴로 바꾼다. 단위는 뒤에 오는 글이나 brief가 붙인다 */
const terse = p => typeof p === 'string' ? p : p.on ? p.on.own.map(terse).join('') : p.kind === 'money' ? money(p.shown).replace(/원$/, '') || p.shown : p.shown;
/** 업체에 보낼 문장. 안 적은 칸은 처음 꼴 그대로 둔다 */
export const fill = (text, values) => join(compose(text, values, true));
/** 적은 값만 짧게: ‘실내건축 1년, 창호 2년’. 칸 이름(write.names)을 붙이고, 이름만으로 안 되는 문장은 따로 적어 둔 꼴(write.short: ‘연 {1}, 하루 {2}’)에 넣는다.
 *  대답만으로 정해진 칸(write.yes), 속이 빈 갈래, 견줄 값이 아닌 칸(names의 null)은 뺀다 */
export const brief = (write, values = {}) => {
  const all = compose(write.text, values), inner = p => p.on?.own.filter(o => typeof o !== 'string') || [], say = p => (p.wrap ? p.shown.slice(1, -1) : terse(p)) + (p.free ? '' : p.unit);
  if (write.short) {
    const cells = new Map(all.filter(p => typeof p !== 'string').flatMap(p => [p, ...inner(p)]).map(p => [p.i, p]));
    return [...all.filter(p => p.on && !inner(p).length).map(p => p.shown), ...write.short.split(', ').map(s => { let whole = true; const t = s.replace(/\{(\d)\}/g, (_, i) => { const p = cells.get(+i); if (p && given(p, values)) return say(p); whole = false; return ''; }); return whole ? t : ''; }).filter(Boolean)].join(', ');
  }
  let out = '', near = null;   // near: 앞 칸의 단위. 그 뒤로 다른 말이 없으면 ‘6박 7일’처럼 쉼표 없이 잇는다
  for (const p of all) {
    if (typeof p === 'string') { if (near != null && p.replace(near, '').trim()) near = null; continue; }
    const told = p.on && (inner(p).length ? !inner(p).some(o => given(o, values)) : write.yes?.[p.i] === p.options.indexOf(p.on)), name = write.names?.[p.i]; if (!given(p, values) || told || name === null) { near = null; continue; }
    const [ahead, behind] = (name || '').split('{}');
    out += (!out ? '' : near != null ? ' ' : ', ') + (behind == null ? `${say(p).startsWith(ahead) ? '' : ahead} ${say(p)}`.trim() : ahead + say(p) + follow(behind, { kind: 'text' }, say(p))); near = p.unit;
  }
  return out;
};
/** 적은 금액을 셈할 수로: 1,650,000 → 1650000, ‘약 3백만 원’ → 3000000, ‘20만원(현금)’ → 200000, 0 → 0. 비었거나 비율이나 수 아닌 말이면 NaN */
const won = v => {
  const s = String(v ?? '').replace(/\([^()]*\)|[,\s₩]/g, '').replace(/^(약|한|대략|총)/, '').replace(/원?(정도|쯤)?$/, ''); if (!/^(?:\d+(?:\.\d+)?(?!\d)|[일이삼사오육칠팔구십백천만억])+$/.test(s)) return NaN;
  let all = 0, part = 0, n = 0; for (const [x] of s.matchAll(/[\d.]+|./g)) { const k = { 십: 10, 백: 100, 천: 1e3 }[x], big = { 만: 1e4, 억: 1e8 }[x]; if (k) { part += (n || 1) * k; n = 0; } else if (big) { all += (part + n || 1) * big; part = n = 0; } else n = '일이삼사오육칠팔구'.indexOf(x) + 1 || +x; } return all + part + n;
};
/** 금액 칸 여럿을 더한 값. 하나라도 비었으면 0 */
export const total = (list, values = {}, read = won) => list.every(i => read(values[i]) >= 0) ? list.reduce((n, i) => n + read(values[i]), 0) : 0;
/** 한도를 벗어난 칸들: [{ i: 칸 번호, n: '10%', how: '이하' }]. 금액으로 적는 계약금은 모두 얼마인지로 나눠 몇 %인지 셈하고(write.cap) 그 값을 now에 넣는다 */
export function excess(write, values = {}) {
  const out = gaps(write.text, values).filter(g => given(g, values) && over(g, values[g.i])).map(g => ({ i: g.i, n: g.limit.n + g.unit, how: g.limit.how }));
  const { cap } = write, v = String(cap && values[cap.i] || ''), now = !v ? 0 : /%|프로|퍼센트/.test(v) ? Math.max(0, ...rates(v)) : won(v) * 100 / total(cap.of, values);   // ‘20%’처럼 비율로 적은 계약금은 그대로 견준다
  if (now > cap?.n && now < Infinity) out.push({ i: cap.i, n: cap.n + '%', how: '이하', now: Math.max(Math.round(now * 10) / 10, cap.n + .1) + '%' });
  return out;
}
/** 업체에 보내거나 계약서에 옮길 문장. 금액이 한도를 넘었으면 ‘10%를 넘지 않는다’가 빠진 꼴(write.cap.plain)로 적는다. 30%를 적고 10%라고 하면 앞뒤가 안 맞는다 */
export const sentence = (write, values) => fill(excess(write, values).some(x => x.now) ? write.cap.plain : write.text, values);
/** 좋은 답을 들으면 저절로 정해지는 칸: ‘재 보고 냈대요’ → 실측하고 */
export const implied = write => Object.fromEntries(Object.entries(write.yes || {}).map(([i, k]) => [i, slots(write.text).find(g => g.i === +i).options[k].name]));
