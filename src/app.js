// 화면. 들어야 할 말을 굵은 글자로 놓고, 나온 말은 홀쭉하게 만든다.
import { finder } from '/ear/find.js';
import { asks as listenFor } from '/ear/again.js';
import { Listener, engine, microphone, supported, light, dark } from '/listen.js';
import { gaji, clock, esc, josa, day, size, span, askUrl, around } from '/ko.js';
import { count } from '/count.js';
import { fresh } from '/fresh.js';
import { plan, move, ics, google, carried } from '/days.js';
import { compose, slots, gaps, sentence, empty, excess, brief, implied, money, rate, total as sumOf } from '/fill.js';
import { draw, send } from '/card.js';
import * as keep from '/keep.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
/** 같은 글은 다시 쓰지 않는다. 누르고 있는 단추의 글을 새로 쓰면 아이폰 사파리가 그 누름을 버린다 */
const put = (el, s) => { if (el.textContent !== s) el.textContent = s; };
const field = JSON.parse($('#field')?.textContent || 'null');
// 카카오톡이나 인스타그램 안쪽 창은 마이크, 내려받기, 보내기를 막기도 한다. 막힌 자리에서 사파리나 크롬으로 나가는 길을 알린다
const UA = navigator.userAgent, kakao = /KAKAOTALK/i.test(UA), inside = kakao || /NAVER\(inapp|Instagram|FBAN|FBAV|; ?wv\)/i.test(UA), OUT = '앱 안에서 연 창이라 막혔을 수 있습니다. 창 메뉴에서 다른 브라우저로 열어 주세요.';

document.addEventListener('click', e => { const b = e.target.closest('[data-do=copy]'); if (b) copy(b.dataset.text, b); });
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});
// 쪽을 넘기는 움직임이 중간에 끊겨도 오류로 남기지 않는다
for (const name of ['pageswap', 'pagereveal']) addEventListener(name, e => { for (const p of [e.viewTransition?.ready, e.viewTransition?.finished]) p?.catch(() => {}); });

async function copy(text, button) {
  const was = button.innerHTML;
  try { await navigator.clipboard.writeText(text); button.textContent = '복사했습니다'; } catch { button.textContent = '복사가 막혀 있습니다'; }
  setTimeout(() => button.innerHTML = was, 1600);
}

// ── 뜨는 화면 하나를 돌려 쓴다 ─────────────────
const GLUE = /\)(?=[가-힣])(?![^<]*(>|<\/textarea))/g;   // ‘(2주)이고’가 괄호 뒤에서 갈라지지 않게 붙인다
const sheet = document.createElement('dialog'); sheet.className = 'sheet'; document.body.append(sheet);
// 아이폰은 두 번 두드려도 click의 detail이 늘 1이다. 같은 자리를 0.4초 안에 다시 누른 것도 둘째 두드림으로 본다(느린 폰을 생각해 첫 두드림의 처리가 끝난 때부터 잰다)
let tapped = [-1e3, 0, 0]; addEventListener('click', e => { const [t, x, y] = tapped, now = tapped = [e.timeStamp, e.clientX, e.clientY]; setTimeout(() => now[0] = performance.now()); e.twice = e.detail > 1 || e.detail === 1 && e.timeStamp - t < 400 && Math.hypot(e.clientX - x, e.clientY - y) < 30; }, true);
let opened = 0, shut = 0;   // 두 번 두드렸을 때 둘째 두드림이 막 열린 창이나 막 바뀐 질문의 단추, 창이 닫힌 자리의 말을 누르지 않게 한다
sheet.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !(e.twice && performance.now() - opened < 800)) sheet.acts[b.dataset.act]?.(b); });
sheet.addEventListener('close', () => { shut = performance.now(); if (typed) { back(); eye.addEventListener('resize', back, { once: true }); setTimeout(() => eye.removeEventListener('resize', back), 1200); } sheet.onend?.(); });
// 자판이 올라오면 창을 남은 화면에 맞춘다. 그대로 두면 맨 아래 단추가 자판 뒤로 숨는다. 아이폰은 글 칸을 보이려고 뒤의 쪽까지 밀어 올리므로, 자판을 썼으면 창을 닫을 때 있던 자리로 돌린다
const eye = window.visualViewport; let typed = false, was = 0;
const back = () => scrollTo({ top: was, behavior: 'instant' });
const above = e => {   // 적을 칸이 없는 창은 줄이지 않는다. [다음 질문]을 누르면 자판이 다 내려가기 전에도 제 크기로 보인다
  if (!eye) return; const up = sheet.open && !!$('.gap, textarea, .body > input', sheet) && eye.scale < 1.01 && document.documentElement.clientHeight - eye.height > 120, body = $('.body', sheet); typed ||= up;
  sheet.classList.toggle('up', up); sheet.classList.remove('tight'); sheet.style.cssText = up ? `height:${eye.height}px;inset:${eye.offsetTop}px 0 auto;margin:0` : ''; if (up && body.scrollHeight > body.clientHeight + 1) sheet.classList.add('tight'); if (up && e?.type !== 'scroll') $('.slot:focus-within', sheet)?.scrollIntoView({ block: 'nearest' });
};
for (const on of ['resize', 'scroll']) eye?.addEventListener(on, above);
sheet.addEventListener('keydown', e => {   // 자판의 [완료]. 한글을 조합하는 중의 엔터는 넘긴다
  if (e.key !== 'Enter' || !e.target.matches('[enterkeyhint]') || e.isComposing || e.keyCode === 229) return; e.preventDefault();
  const all = e.target.matches('.gap') ? $$('.gap', sheet).filter(g => !g.closest('.off')) : [], next = all[all.indexOf(e.target) + 1], go = $('.acts .b.on', sheet); if (next) return next.focus();   // 문장 속 빈칸에서는 다음 빈칸으로 간다
  if (!$('.lines', sheet)) return go?.click(); sheet.classList.remove('up'); go?.focus();
});
/** 창을 띄운다. ‘10%까지’와 ‘몇 년’은 줄 사이에서 갈라지지 않게 묶는다(글 칸과 태그 속은 빼고) */
function show(title, body, buttons = [], { side = '', onend, skip } = {}) {
  const again = sheet.open, at = again && document.activeElement?.closest('.acts') ? document.activeElement.dataset.act : '';
  sheet.setAttribute('aria-label', title); sheet.onend = null; sheet.acts = { close: () => sheet.close() };
  buttons.forEach(([, act], i) => sheet.acts['b' + i] = act); if (skip) sheet.acts.skip = skip[1];
  sheet.innerHTML = `<header><b>${title}</b><span>${side}</span><button class="t" data-act="close">닫기</button></header><div class="body">${body.replace(/몇 (?=[가-힣%])(?![^<]*(>|<\/textarea))/g, '몇\u00a0').replace(/[^\s<>"]*%[가-힣]+(?![^<]*(>|<\/textarea))/g, '<span class="tie">$&</span>').replace(GLUE, ')\u2060')}</div>
<div class="acts">${buttons.map(([label], i) => `<button class="b${i === buttons.length - 1 ? ' on' : ''}" data-act="b${i}">${label}</button>`).join('')}${skip ? `<button class="t" data-act="skip">${skip[0]}</button>` : ''}</div>`;
  if (!again) { typed = false; was = scrollY; sheet.showModal(); } opened = performance.now(); sheet.onend = onend; $('.body', sheet).scrollTop = 0;
  const q = $('.ask, h2', sheet); if (q) { q.id = 'q'; q.tabIndex = -1; $$('.acts button', sheet).forEach(b => b.setAttribute('aria-describedby', 'q')); if (again && !at) q.focus({ preventScroll: true }); }   // 질문이 바뀌면 화면 읽기도 새 질문을 읽는다
  if (at) ($(`.acts [data-act=${at}]`, sheet) || $('.acts .b.on', sheet))?.focus(); above();   // 창을 갈아 끼워도 누르던 단추에 초점을 둔다
}

const stage = $('#stage');
if (stage && field) desk();

function desk() {
  const query = new URLSearchParams(location.search), words = new Map(field.words.map(w => [w.id, w]));
  const items = new Map($$('.w', stage).map(li => [li.dataset.id, li])), heard = new Map(), fills = new Map(), lines = new Map();   // fills: 말마다 계약서 문장의 빈칸에 적은 값 { 칸 번호: 글 }. lines: [계약서 문장]에서 손으로 고르거나(true) 뺀(false) 말
  const head = $('h1', stage), state = $('.state', stage), talk = $('.talk', stage), dock = $('.dock', stage), title = head.innerHTML, idleDock = dock.innerHTML, hint = state.textContent, [begin, back] = hint.split(/\. (?=.)/);   // 켜는 때, 다시 켤 까닭
  const busy = () => ['listen', 'closing', 'feed', 'halt'].includes(mode);
  /** 듣는 중에 새로 고치거나 떠나려 하면 브라우저가 한 번 묻는다. 듣지 않을 때는 걸어 두지 않는다 */
  const stay = e => e.preventDefault(), guard = on => on ? addEventListener('beforeunload', stay) : removeEventListener('beforeunload', stay);
  // 아이폰 사파리에는 beforeunload가 없다. 떠나거나 다른 앱으로 갈 때 여태 들은 것을 적어 두면 [방금 한 상담 다시 보기]로 이어 볼 수 있다
  for (const on of ['pagehide', 'visibilitychange']) addEventListener(on, () => { if ((busy() || mode === 'hand') && heard.size && (on === 'pagehide' || document.hidden)) keep.setJust(field.id, { ...pack(), how: mode === 'hand' ? '손으로 지우다가 화면을 떠났습니다.' : '듣는 중에 화면을 떠나 여기까지 들었습니다.', kind, on: talked }); });
  let mode = 'idle', last = '', run = 0, today = null, talked = '', demo = false, calm = false, whose = null;   // run: 예시를 새로 틀거나 그만둘 때마다 하나씩 올라간다. today: 그날 물어볼 말만 띄웠을 때 그날. demo: 첫 화면에 예시가 지나가는 중. calm: 움직임 없이 바꾼다. whose: 그날 화면에 편 적어 둔 상담. 그날 들은 답도 거기 적는다
  let taking = false, seen = keep.raw(field.id); const wrote = x => { seen = keep.raw(field.id); return x; };   // seen: 이 탭이 마지막으로 읽거나 쓴 기록. 다른 탭이 고쳤는지 이것과 견준다(sync)
  let kind = 'idle', saved = null, whole = false, noted = false;   // noted: 이 상담에 한 번이라도 적은 것이 있다. kind: 끝난 상담이 어디서 왔나(listen, feed, paste, hand, sample, kept). saved: 적어 둔 상담. whole: 나온 말까지 보이는 중

  // ── 글자 크기 맞추기: 한 화면에 꼭 차는 가장 큰 크기를 찾는다 ──
  // 창 크기는 innerWidth로 재지 않는다. 휴대폰은 글자가 옆으로 넘치면 그 값을 늘려 버려, 재면서 점점 커진다
  const page = document.documentElement; let tall = 0, width = 0, fonts = false;
  /** 첫 화면이 쓸 높이와 100svh. 그 둘이 다른 창이 있다: 앱 안쪽 창, 켤 때에 따라서는 아이폰 사파리도 100svh를 보이는 높이보다 크게 셈한다. 작은 쪽을 쓴다 */
  function room() { const own = stage.style.minHeight; stage.style.minHeight = ''; const svh = parseFloat(getComputedStyle(stage).minHeight) || page.clientHeight; stage.style.minHeight = own; return [Math.min(svh, page.clientHeight), svh]; }
  function fit() {
    // 모두 굵을 때의 폭으로 잰다. 홀쭉해진 말이 섞인 채 재면 글자를 너무 크게 잡아 화면 아래로 넘친다
    if (whole) return void (width = page.clientWidth);   // 나온 말까지 펼친 화면은 내려 읽는다. 맞추면 확인할 말이 11px로 작아진다
    const [h, svh] = room(); tall = h; width = page.clientWidth; stage.style.minHeight = h < svh - 1 ? h + 'px' : '';   // 100svh가 크면 무대도 보이는 높이로 줄인다. 그대로 두면 늘 넘친 줄 알고 글자를 가장 작게 줄인다
    const lis = [...items.values()], set = (k, v) => stage.style.setProperty(k, v), was = lis.map(li => ['said', 'maybe'].filter(c => li.classList.contains(c)));
    stage.classList.add('still'); lis.forEach(li => { li.style.width = ''; li.classList.remove('said', 'maybe'); });
    const over = u => { set('--u', u + 'px'); return stage.offsetHeight > tall + 1 || lis.some(li => !li.hidden && li.offsetWidth > li.parentNode.clientWidth); };
    // 하한 2.2: 가장 작은 글자가 11px. 그래도 넘치면 다섯 단의 차이를 줄여 다시 잰다. 그래도 안 들어가는 폰에서는 아래로 조금 넘기고 단추만 붙들어 둔다
    // 다섯 단의 차이까지 줄여도 넘치면, 다른 데에도 있는 문장을 접는다(.tight)
    stage.classList.remove('tight'); const fits = () => [1, .75, .5, .3].some(k => { set('--k', k); return !over(2.2); }); if (!fits()) { stage.classList.add('tight'); fits(); }
    // 한 번 잴 때마다 화면을 다시 짜게 되므로 적게 잰다: 조금씩 키우다 넘치면 그 사이만 반씩 좁힌다
    let lo = 2.2, hi = lo * 1.12; while (hi < page.clientWidth / 14 && !over(hi)) { lo = hi; hi *= 1.12; }
    for (let i = 0; i < 5; i++) { const u = (lo + hi) / 2; if (over(u)) hi = u; else lo = u; }
    set('--u', lo + 'px');
    // 굵기가 바뀌어도 자리가 흔들리지 않게 폭을 붙들어 둔다. 글꼴이 아직이면 그 폭이 달라지므로 두었다가 다시 맞출 때 한다
    if (fonts) lis.map(li => li.getBoundingClientRect().width).forEach((w, i) => lis[i].style.width = Math.floor(w * 100) / 100 + 'px'); lis.forEach((li, i) => li.classList.add(...was[i]));
    requestAnimationFrame(() => stage.classList.remove('still'));
  }

  /** 1초마다 바뀌는 시계나 지나가는 예시를 화면 읽기 프로그램이 되풀이해 읽지 않게 한다 */
  function hush(on) { state.setAttribute('aria-live', on ? 'off' : 'polite'); }
  /** sure가 false면 비슷한 말만 들린 것: 반쯤 홀쭉하게 두고 끝에 묻는다. row는 그 말이 든 문장 */
  function said(id, at, phrase, sure = true, row = '') {
    const was = heard.get(id); if (was && (was.sure || !sure)) return false;
    heard.set(id, { at, phrase, sure, row, late: mode === 'done' && !phrase && at == null }); items.get(id).classList.remove('maybe'); items.get(id).classList.add(sure ? 'said' : 'maybe'); $('a', items.get(id)).setAttribute('aria-label', `${words.get(id).word}, ${sure ? '나온 말' : '비슷하게만 들린 말'}`); return true;
  }
  /** 그 말이 든 문장 뒤로 같은 토막에 이어진 글. 묻고 답한 말이 한 토막에 함께 적히기도 한다 */
  const rest = (text, phrase) => { const rows = text.trim().replace(/([.?!])\s+/g, '$1\n').split('\n'), i = rows.findIndex(l => l.includes(phrase)); return i < 0 ? '' : rows.slice(i + 1).join(' ').trim(); };
  let past = [], waiting = [];   // past: 방금 들은 토막 셋, 가까운 것부터
  /** 들린 말을 그 말이 든 문장, 바로 다음 말과 함께 적는다. 손님이 묻고 업체가 대답하므로, 다음 말까지 보여야 답을 들었는지 가릴 수 있다. 업체가 한 말인 줄 알면 다음 말은 적지 않는다 */
  function hear(hits, text, at, who = '') {
    waiting.forEach(h => h.next = { who, row: around(`${h.more} ${text}`) }); waiting = []; past = [{ text, who }, ...past].slice(0, 3);
    for (const { id, phrase, sure } of hits) {
      const n = Math.max(past.findIndex(t => t.text.includes(phrase)), 0), from = past[n], after = past[n - 1]; if (!said(id, at, phrase, sure, around(from.text, phrase))) continue;
      const h = heard.get(id); h.who = from.who; h.more = from.who ? '' : rest(from.text, phrase);
      if (after) h.next = { who: after.who, row: around(`${h.more} ${after.text}`) }; else if (!who || who === '손님') { if (h.more) h.next = { who, row: around(h.more) }; waiting.push(h); }
    }
  }
  function unsaid(id) { heard.delete(id); fills.delete(id); lines.delete(id); items.get(id).classList.remove('said', 'maybe', 'no'); $('a', items.get(id)).removeAttribute('aria-label'); }
  /** 업체의 대답을 적는다. told는 약속받은 말, no는 불리한 답을 들은 말. 둘 다 나온 말로 치되, 약속은 [계약서 문장]에 골라 두고 불리한 답은 결과 화면에 남긴다 */
  function answer(id, how) { said(id, null, ''); const h = heard.get(id); delete h.lent; h.told = how === 'told'; h.no = how === 'no'; lines.delete(id); if (h.told && words.get(id).write.yes && !fills.has(id)) fills.set(id, implied(words.get(id).write)); items.get(id).classList.toggle('no', h.no); $('a', items.get(id)).setAttribute('aria-label', `${words.get(id).word}, ${h.no ? BAD : '약속받은 말'}`); }
  const BAD = '불리한 답을 들은 말', told = () => field.words.filter(w => heard.get(w.id)?.told), refused = () => field.words.filter(w => heard.get(w.id)?.no);
  const left = () => field.words.filter(w => !heard.get(w.id)?.sure && (!today || today.words.includes(w.id))), vague = () => field.words.filter(w => heard.get(w.id)?.sure === false), gone = () => field.words.length - left().length;
  /** [계약서 문장]에 낼 말. 그날 화면에는 그날 말만 내지만, 계약하는 날에는 앞에서 약속받은 말도 모두 낸다. 도장을 찍는 자리에서 문장이 빠지면 안 된다 */
  const here = w => !today || today.words.includes(w.id) || today.id === 'sign' && !!(heard.get(w.id)?.sure || fills.has(w.id) || lines.get(w.id));
  /** [계약서 문장]에 골라 둘 말: 약속받은 말, 값을 적어 둔 말, 손으로 고른 말. 불리한 답을 들은 말과 손으로 뺀 말은 넣지 않는다 */
  const drafted = () => field.words.filter(w => here(w) && !heard.get(w.id)?.no && (lines.get(w.id) ?? (heard.get(w.id)?.told || fills.has(w.id))));
  /** 상담에서 나온 말의 수. 끝난 뒤에 따로 묻고 들은 답(late)은 빼고 센다. 되살리면 준다 */
  const came = () => field.words.filter(w => { const h = heard.get(w.id); return h?.sure && !h.late; }).length;

  function line(text, hits = [], at = 0, who = '') {
    let html = esc(text);
    for (const h of hits) html = html.replace(esc(h.phrase), m => `<mark>${m}</mark>`);
    const li = document.createElement('li'); li.innerHTML = `<time>${clock(at)}</time>` + (who ? `<b>${who}:</b> ` : '') + html; talk.append(li);
    while (talk.scrollHeight > talk.parentNode.clientHeight * .62 && talk.children.length > 1) talk.firstChild.remove();
    if (mode === 'idle' && !talk.offsetHeight) state.innerHTML = `<i class="tag">예시</i>${li.innerHTML}`;   // 휴대폰 첫 화면에는 받아 적은 글을 둘 자리가 없어 제목 아래 한 줄로 보여 준다. 내 상담을 듣는 줄 알지 않게 늘 예시라고 붙인다
  }

  /** [그만두기]가 아니라 아래의 [예시 결과 열기], [받은 견적서 붙여 넣기], 적어 둔 상담을 눌렀으면, 듣거나 손으로 지우던 것을 되찾게 남긴다 */
  const hold = () => { if ((busy() || mode === 'hand') && heard.size) keep.setJust(field.id, { ...pack(), how: mode === 'hand' ? '손으로 지우다가 멈춘 상담입니다.' : '듣다가 멈춘 상담입니다.', kind, on: talked }); };
  function reset(next = 'idle') {
    if (next !== 'idle') hold(); if (whose && next !== 'day') leave(whose.id);   // 떠났다가 다시 열면 업체를 새로 고른다
    if (mode === 'listen') ear.stop();
    hush(['listen', 'sample', 'feed'].includes(next)); guard(['listen', 'feed'].includes(next)); run++; demo = false; mode = kind = next; talked = ['listen', 'sample'].includes(next) ? now() : ''; today = saved = whose = null; whole = noted = false; stage.classList.remove('whole'); stage.dataset.state = next; [...heard.keys()].forEach(unsaid); fills.clear(); lines.clear(); past = []; waiting = []; talk.replaceChildren(); state.textContent = next === 'idle' ? hint : '';
    items.forEach(li => li.hidden = false); lay([['', [...field.words].sort(rarest)]]); head.innerHTML = title; if (next === 'idle') { dock.innerHTML = idleDock; shelf(); if (!resume() && unsaved()) read(); } fit();
  }

  const change = f => {
    if (calm || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return f();
    const move = document.startViewTransition(f); for (const p of [move.ready, move.finished]) p.catch(() => {});   // 움직이는 사이 화면 크기가 바뀌면 움직임만 건너뛴다
  };
  /** 말을 차례로 놓는다. groups는 [이름, 말들, 까닭, 모양]의 목록이고, 이름이 있으면 그 앞에 금을 긋고 적는다 */
  function lay(groups) {
    const box = $('.words', stage); $$('.cut', box).forEach(li => li.remove());
    for (const [name, list, why = '', look = ''] of groups) {
      if (name && list.length) {
        const cut = (cls, html) => { const li = document.createElement('li'); li.className = 'cut ' + cls; li.innerHTML = html; box.append(li); };
        if (look) cut('rule', ''); cut(look, `<b>${name} ${gaji(list.length)}</b>${why && ` ${why}`}`);
      }
      box.append(...list.map(w => items.get(w.id)));
    }
  }
  const total = () => tally.answers, rarest = (a, b) => a.now - b.now || a.n - b.n, few = w => size(w.now / total()) < 3;
  /** 물어볼 차례: 안 나온 말을 AI 답에 드문 것부터, 비슷하게만 들린 말은 맨 뒤에. 그날의 질문을 모두 따로 쓴 날(짐에 난 흠집)에는 쓴 차례대로 */
  const asks = () => { const turn = w => today.words.indexOf(w.id), rest = left().sort(today?.asks && today.words.every(id => today.asks[id]) ? (a, b) => turn(a) - turn(b) : rarest); return [...rest.filter(w => !heard.has(w.id)), ...rest.filter(w => heard.has(w.id))]; };
  /** 상담의 결과는 GenRank.com의 답이 둘로 가른다. AI에게 물어도 듣기 어려운 말은 이 자리에서 먼저 묻고, AI 답에 나오는 말은 이어서 묻는다. 불리한 답을 들은 말은 지우지 않고 따로 놓는다 */
  function sort(all) {
    const rest = asks(), sure = rest.filter(w => !heard.has(w.id)), got = field.words.filter(w => { const h = heard.get(w.id); return h?.sure && !h.told && !h.no; });
    const ai = pick.ai.value ? '고른 AI' : 'AI';
    lay([['먼저 물어볼 말', sure.filter(few), `${ai} 답에 거의 없습니다`], ['이어서 물어볼 말', sure.filter(w => !few(w)), `${ai} 답에도 나옵니다`],
      ['비슷한 말만 나와 확인할 말', rest.filter(w => heard.has(w.id)), '', 'near'], [BAD, refused(), '', 'near'],
      [all ? '약속받은 말' : '', told()], [all ? '답을 들은 말' : '', got.filter(w => heard.get(w.id).late)], [all ? '나온 말' : '', got.filter(w => !heard.get(w.id).late)]]);
  }
  /** 무엇부터 물어볼지도 답이 정한다. AI 답에 가장 드문 말이 먼저다 */
  function first() {
    const [w] = left().filter(w => !heard.has(w.id)).sort(rarest);
    return w ? ` 먼저 이렇게 물어보세요. “${esc(wording(w))}” <span class="few">${basket()} ${total()}편${w.now ? ` 가운데 ${w.now}편${w.now / total() > .12 ? '이' : '만'} 알려 준` : '이 한 번도 알려 주지 않은'} 말입니다.</span>` : '';
  }
  const pack = () => ({ at: Date.now(), heard: [...heard], fills: [...fills], lines: [...lines] });
  /** 답이 바뀌었나. 열어 보기만 했으면 상담한 때를 그대로 둔다. 어제 상담을 훑어보았다고 다음 업체의 답이 거기에 이어지면 안 된다 */
  const mark = v => JSON.stringify([(v.heard || []).map(([id, h]) => [id, !!h.sure, !!h.told, !!h.no]), v.fills || [], v.lines || []]);
  /** 끝난 상담을 이 탭에 남기고, 적어 둔 상담이면 그 기록도 고친다. 하나씩 묻는 도중에 새로 고쳐도 적은 답이 사라지지 않는다. 그날 화면에서 들은 답은 그 업체의 기록에 바로 적고, 어느 업체인지 모르면 날마다 따로 남긴다.
   *  아무것도 적지 않은 상담은 남기지 않는다. 열었다 바로 닫은 창이 앞 상담을 덮으면 안 된다 */
  const stash = () => {
    if (taking) return; const pile = pack();   // taking: 다른 탭이 고친 것을 받는 중(sync). 받기만 하고 적지 않는다
    if (today) {
      const v = whose && keep.visits(field.id).find(v => v.id === whose.id), key = `${field.id}/${today.id}`; keep.setJust(key, { ...pile, of: whose?.id });
      if (v) whose = wrote(keep.save({ ...record(v), ...(today.asks && { asked: { ...v.asked, [today.id]: part(pile, today, true) } }) })) || v; return;   // asked: 그날만의 질문에 들은 답. 상담 때의 답과 섞지 않는다
    }
    if (mode !== 'done') return;
    if (['listen', 'feed', 'paste', 'hand'].includes(kind) && (noted ||= !!(heard.size || fills.size || lines.size))) { const old = keep.just(field.id); keep.setJust(field.id, { ...pile, ...(old?.at && old.kept === saved?.id && mark(old) === mark(pile) && { at: old.at }), how: last, kind, on: talked, kept: saved?.id }); }
    if (saved) saved = wrote(keep.save(record(saved))) || saved;
  };
  const restoreOne = (id, h) => { said(id, h.at, h.phrase, h.sure, h.row); if (h.told || h.no) answer(id, h.no ? 'no' : 'told'); Object.assign(heard.get(id), h); };
  /** 이 탭에 남겨 둔 것을 그대로 되살린다. ok가 있으면 그 말만 되살린다 */
  const restore = (v, ok = () => true) => {
    const pass = ([id]) => words.has(id) && ok(id); v.heard.filter(pass).forEach(([id, h]) => restoreOne(id, h));
    for (const [to, list] of [[fills, v.fills], [lines, v.lines]]) { [...to].filter(pass).forEach(([id]) => to.delete(id)); (list || []).filter(pass).forEach(([id, x]) => to.set(id, x)); }
  };
  /** 적어 둔 상담을 화면에 편다. but은 그날 다시 물어야 해서 펴지 않을 말 */
  const unfold = (v, but = {}) => {
    const each = (ids, act) => (ids || []).forEach(id => words.has(id) && !but[id] && act(id));
    each(v.said, id => said(id, null, '')); each(v.near, id => said(id, null, '', false)); each(v.told, id => answer(id, 'told')); each(v.no, id => answer(id, 'no')); each(v.late, id => { const h = heard.get(id); if (h) h.late = true; });
    if (v.fills) fills.clear(); for (const [to, from] of [[fills, v.fills || {}], [lines, v.lines || {}]]) each(Object.keys(from), id => to.set(id, from[id]));
  };
  /** 끝났는데 아직 적어 두지 않은 상담 */
  const unsaved = () => { const v = keep.just(field.id); return v && (v.heard?.length || v.fills?.length || v.lines?.length) && !v.kept ? v : null; };
  /** 한 시간이 안 지났으면 같은 업체 앞이라고 보고 이어 적는다. 더 지났으면 다음 업체일 수 있다 */
  const recent = v => Date.now() - (v.at || 0) < 36e5, which = v => { const on = v.at ? dated(v.at) : now(); return on === now() ? '방금 한 상담' : `${day(on)} 상담`; };
  /** 오늘 상담이어도 한 시간이 지났으면 몇 시 상담인지 적는다. 여러 곳을 다닌 날에는 어느 곳인지 알아야 이름을 적는다 */
  const whichAt = v => { const t = new Date(v.at || 0), h = t.getHours(), m = t.getMinutes(); return recent(v) || dated(t) !== now() ? which(v) : `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''} 상담`; };
  /** 달력 링크를 다른 폰이나 브라우저에서 열었으면 링크의 번호로 적는다. 그래야 새로 고치거나 다음 알림을 열어도 그 기록을 편다. 그 번호의 기록이 이미 있으면 덮지 않고 새로 적는다 */
  const linked = d => { const id = d && query.get('day') === d.id && carried(location.hash)?.of; return id && /^[0-9a-z]+$/.test(id) && !keep.visits(field.id).some(v => v.id === id) ? { id } : {}; };
  /** 적어 두지 않은 상담이 있으면 새로 시작하기 전에 한 번 묻는다. 말없이 시작하면 거기서 들은 답이 지워진다 */
  const anew = go => () => {
    hold(); const v = unsaved(); if (!v) return go();
    show('새로 시작하기', `<h2>${whichAt(v)}을 적어 두고 시작할까요?</h2>${called}<p class="why">적어 두지 않고 시작하면 그 상담에서 들은 답은 지워집니다.</p>`, [
      ['지우고 시작', () => { along(null, v.how); keep.setJust(field.id, { heard: [], kept: '-' }); if (mode === 'idle') reset(); go(); }],   // kept를 남긴다. 뒤로 가기로 되살아난 쪽이, 그 상담을 지웠거나 적어 둔 것을 안다
      ['적어 두고 시작', () => { const made = wrote(keep.save(record({ name: name(), ...linked(field.days?.find(d => v.how === tale(d))) }, { heard: new Map(v.heard), fills: new Map(v.fills), lines: new Map(v.lines), on: v.on }))); if (!made) return $('.why', sheet).textContent = '이 브라우저가 저장을 막아 적어 두지 못했습니다.'; along(made, v.how); keep.setJust(field.id, { heard: [], kept: made.id }); mine(); if (mode === 'idle') reset(); go(); }]
    ], { skip: ['그 상담 보기', () => { sheet.close(); scrollTo({ top: 0, behavior: 'instant' }); just(); }] });
  };
  const recall = v => { reset(v.kind); talked = v.on || ''; restore(v); mode = 'done'; noted = true; last = v.how; hush(false); guard(false); };
  function finish(how) {
    const n = left().length, v = vague().length, deaf = !heard.size && ['listen', 'feed'].includes(kind) && mode !== 'done'; mode = 'done'; run++; whole = false; stage.classList.remove('whole'); last = how; hush(false); guard(false);
    if (deaf) return change(() => {   // 하나도 못 알아들었으면 업체가 말하지 않은 것인지 폰이 못 들은 것인지 모른다
      stage.dataset.state = 'done'; head.textContent = '알아들은 말이 없습니다.'; state.textContent = `${how} 폰이 멀었다면 들은 말을 손으로 지워 주세요.`; lay([['', asks()]]);
      dock.innerHTML = `<button class="b" data-do="${kind === 'feed' ? 'call">다른 녹음 넣기' : 'listen">다시 듣기'}</button><button class="b on" data-do="hand">손으로 지우기</button><div class="more"><button class="t" data-do="reset">처음으로</button></div>`; fit();
    });
    stash(); if (saved) mine();
    change(() => {
      stage.dataset.state = 'done';
      head.textContent = n > v ? `안 나온 말 ${gaji(n - v)}` : v ? `${gaji(v)}만 확인하면 됩니다.` : [...heard.values()].some(h => h.told || h.no || h.late) ? '다 물어봤습니다.' : '들어야 할 말이 다 나왔습니다.';
      state.innerHTML = esc(how).replace(/(한 |\d+)가지(?=(가 (나왔|있었)|를 지웠)습니다)/, () => `<button class="t" data-do="all">${gaji(came())}</button>`) + first();   // 나온 말로 지운 것이 맞는지 바로 열어 본다
      sort(!n); items.forEach((li, id) => li.hidden = n > 0 && !!heard.get(id)?.sure && !heard.get(id).no);
      dock.innerHTML = n ? `<button class="b" data-do="sms">문자로 묻기</button><button class="b on" data-do="askall">하나씩 묻기</button>
<div class="more">${shelve('t')}${paper()}<button class="t" data-do="etc">더 보기</button></div>`
        : `${shelve('b')}<button class="b on" data-do="write">계약서 문장</button><div class="more"><button class="t" data-do="etc">더 보기</button></div>`;
      fit(); if (document.activeElement === document.body) { head.tabIndex = -1; head.focus({ preventScroll: true }); }   // 누르던 단추가 사라졌으면 화면 읽기가 결과의 제목부터 읽게 한다
    });
  }

  /** 적어 두는 단추. 예시는 내 상담이 아니라서 적어 두지 않고, 그 자리에 돌아가는 단추를 둔다. 적어 두고 나면 다음 업체로 가는 단추가 된다. 그대로 두고 물으면 다음 업체의 답이 앞 업체의 기록에 들어간다 */
  const shelve = look => {
    const [act, text] = kind === 'sample' ? unsaved() ? ['just', '내 상담 보기'] : ['reset', '처음으로'] : saved ? ['reset', onward()] : ['keep', `이 ${field.other} 적어 두기`];
    return `<button class="${look}" data-do="${act}">${look === 't' && !saved ? `<b>${text}</b>` : text}</button>`;
  };
  /** 계약을 마쳤나: 계약하는 날이 지났거나, 공사나 이사, 입실, 발인의 전날이 왔거나, 계약한 뒤의 질문에 답을 들은 상담이 있다 */
  const closed = () => (keep.dates(field.id).sign || '9') < now() || plan(field.days || [], keep.dates(field.id)).some(d => d.shift === -1 && d.date <= now()) || keep.visits(field.id).some(v => v.asked), onward = () => closed() ? '처음으로' : `다음 ${field.other} 묻기`;
  const paper = () => { const n = drafted().length; return `<button class="t" data-do="write">${n ? `<b>계약서 문장 ${n}개</b>` : '계약서 문장'}</button>`; };
  /** 답을 들었거나 판정을 고친 뒤에 화면을 다시 정리한다. 나온 말까지 펼쳐 두고 고치는 중이면 펼친 채로 둔다 */
  const settle = () => {
    if (mode !== 'done') return today && only(today);
    const open = whole, y = scrollY; calm ||= open; finish(last); if (open) { all(true); calm = false; scrollTo({ top: y, behavior: 'instant' }); }
  }, end = () => { sheet.onend = settle; sheet.close(); };

  // ── 글자 크기는 GenRank.com의 답이 정한다 ─────────────────
  // 질문이나 AI를 고르면 그 답만으로, 새로 잰 주가 더해지면 그 주까지 넣어 다시 정한다
  const pick = { ask: $('.ask select', stage), ai: $('.who select', stage) }, label = el => el.selectedOptions[0].dataset.name || el.selectedOptions[0].textContent, LEAST = 3;
  let tally = field;   // 고른 질문과 AI의 답만 센 값
  /** 지금 세고 있는 답의 이름: ‘AI 답’, ‘고른 질문의 네이버 AI 브리핑 답’ */
  const basket = () => `${pick.ask.value ? '고른 질문의 ' : ''}${pick.ai.value ? label(pick.ai) : 'AI'} 답`;
  function weigh() {
    tally = count(field, pick.ask.value, pick.ai.value); if (!tally.answers) { pick.ask.value = pick.ai.value = ''; tally = count(field); }   // 고른 질문을 더는 재지 않으면 모두 센 값으로 돌아간다
    const q = pick.ask.value, answers = tally.answers, from = $('.from', stage), who = label(pick.ai), picked = !!(q || pick.ai.value); stage.classList.toggle('picked', picked);
    for (const w of field.words) { w.now = tally.words[w.id]; const li = items.get(w.id), s = size(w.now / answers); li.classList.remove('s1', 's2', 's3', 's4', 's5'); li.classList.add('s' + s);
      $('small', li)?.remove(); if (s === 1 && !picked) { const n = document.createElement('small'); n.textContent = `${w.now}편`; li.append(n); } }   // 가장 드문 말에는 몇 편이 말했는지 붙인다. 질문이나 AI를 고르면 가장 큰 말은 모두 0편이라 붙이지 않는다
    const order = [...field.words].sort(rarest);
    if (mode === 'idle') lay([['', order]]);
    $('#of').textContent = answers; if ($('.read', state)) read();
    for (const el of [pick.ask, pick.ai]) { $('span', el.parentNode).textContent = label(el); el.dataset.at = el.value; } $('#by').textContent = josa(who, '이', '가').slice(who.length);
    if (pick.ai.value && !q) $('span', pick.ask.parentNode).textContent = label(pick.ask).replace(/\d+(?=개$)/, field.asks.filter(a => count(field, a, pick.ai.value).answers).length);   // 고른 AI가 되묻기만 해서 답이 남지 않은 질문은 세지 않는다
    // 답이 세 편도 안 되는 짝은 고르지 못하게 한다. 한두 편으로는 그 AI가 빠뜨렸다고 하기 어렵다
    for (const o of pick.ask.options) o.disabled = !!o.value && count(field, o.value, pick.ai.value).answers < LEAST; for (const o of pick.ai.options) o.disabled = !!o.value && count(field, q, o.value).answers < LEAST;
    from.href = q ? askUrl(q) : from.dataset.all; from.textContent = q ? 'GenRank.com의 이 질문' : from.dataset.name; $('.weeks', stage).textContent = span(field.weeks).replace('~', '\u2060~');
    if (mode === 'done') finish(last); else fit();
  }
  /** 화면 읽는 법: 굵기는 상담이, 크기는 AI의 답이 정한다. 질문이나 AI를 골랐으면 그래서 무엇이 커졌는지 적는다 */
  function read() {
    const none = field.words.filter(w => !w.now).length, who = pick.ai.value ? label(pick.ai) : 'AI', loose = $('[data-do=just]', dock);
    state.innerHTML = `<span class="read">${pick.ask.value || pick.ai.value ? `${pick.ask.value ? '이 질문에 ' : ''}${josa(who, '이', '가')} ${none ? `한 번도 안 한 말 ${gaji(none)}가 가장 큽니다` : '모든 말을 한 번은 했습니다'}.` : `굵으면 ${josa(field.other, '이', '가')} 안 한 말, 크면 AI도 거의 안 해 준 말입니다. <span class="how">${loose && !loose.hidden ? '적던 상담은 아래에서 다시 엽니다.' : '상담 때는 마이크를 켜고 폰을 탁자에 두세요.'}</span><span class="wide"> ${back}</span>`}</span>`;
  }
  const ask = () => fresh(field, {
    say(text, again) { const el = $('.fresh', stage), key = el.closest('.key'), up = mode === 'idle' && stage.classList.contains('up'), before = up && key.offsetHeight; el.textContent = text; el.classList.toggle('stay', !!again); if (again === true) { const b = document.createElement('button'); b.className = 't'; b.dataset.do = 'fresh'; b.textContent = '다시 묻기'; el.append(' ', b); } if (up && (key.offsetHeight > before || stage.classList.contains('tight'))) fit(); },   // 줄이 늘었거나 접혀 있을 때만. 읽는 사이에 글자 크기가 흔들리지 않게 한다. again: true면 [다시 묻기]를 붙이고, 'stay'면 글만 붙들어 작은 폰에서도 접지 않는다
    apply(r) {   // 새 주를 더해 다시 센 값으로 바꾼다
      for (const k of ['answers', 'weeks', 'asks', 'ais', 'of', 'by', 'marks']) field[k] = r[k]; for (const w of field.words) w.n = r.words[w.id];
      for (const el of $$('[data-n]')) el.textContent = `${words.get(el.dataset.n).n}편`; for (const el of $$('[data-answers]')) el.textContent = r.answers; for (const el of $$('[data-weeks]')) el.textContent = span(r.weeks);
      weigh();
    }
  });

  // ── 예시 상담 ─────────────────────────────────
  const speaker = l => l.who === 'S' ? field.other : '손님';
  async function preview() {   // 처음 열었을 때 소리 없이 빠르게 한 번 돈다
    if (!field.sample) return;
    const me = ++run; demo = true; hush(true); state.textContent = `${begin}. 곧 예시 상담이 지나갑니다.`; await wait(2200);
    if (me === run && talk.offsetHeight) state.textContent = '예시 상담이 소리 없이 지나갑니다. 나온 말은 홀쭉해집니다.';
    for (const l of field.sample.lines) {
      if (me !== run) return;
      line(l.text, l.hits, l.at, speaker(l)); await wait(420);
      if (me !== run) return;
      hear(l.hits, l.text, l.to, speaker(l)); await wait(l.hits.length ? 1050 : 480);
    }
    if (me === run) shown();
  }
  /** 예시가 지나갔다 */
  function shown() { demo = false; hush(false); read(); }
  /** 예시를 끝난 모습으로 바로 놓는다 */
  function still() { run++; if (!field.sample) return; field.sample.lines.forEach(l => l.hits.forEach(h => said(h.id, l.to, h.phrase, h.sure))); shown(); }
  const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], places = n => COUNT[n] ? `${COUNT[n]} 곳` : `${n}곳`;
  /** 다시 연 사람의 첫 화면. 지나가는 예시 대신 적어 둔 상담의 결과를 놓는다. 다음 업체 앞 탁자에 놓이는 화면이라, 앞 업체의 이름은 이 화면에도 말을 누른 창에도 적지 않는다. of: 적어 둔 상담에서 온 말 */
  function resume() {
    const list = keep.visits(field.id); if (mode !== 'idle' || !list.length) return false;
    const { never } = keep.compare(field.words, list), after = closed(); run++; demo = false; hush(false); talk.replaceChildren(); [...heard.keys()].forEach(unsaid);
    for (const w of field.words) { const at = list.some(v => v.said.includes(w.id)), near = list.some(v => v.near?.includes(w.id)); if (at || near) { said(w.id, null, '', at); heard.get(w.id).of = true; } }
    const near = !never.length && list.length < 2 && [...heard.values()].some(h => !h.sure);
    head.innerHTML = `${never.length ? `${list.length > 1 ? `${places(list.length)} 모두에서` : '지난 상담에서'} 안 나온 말 ${gaji(never.length)}` : list.length > 1 ? '어디서도 안 나온 말은 없습니다.' : near ? '비슷한 말만 나온 것이 남았습니다.' : '지난 상담에서 다 나왔습니다.'}<br>${after || !never.length && list.length > 1 ? '계약서에 적혔는지 보세요.' : never.length || near ? '다음 상담 때 먼저 물어보세요.' : `다음 ${field.other}에도 물어보세요.`}`;
    read(); return true;
  }
  let audio;
  function sample() {
    reset('sample'); head.innerHTML = '나온 말은 홀쭉해집니다.<br>안 나온 말만 굵게 남습니다.'; const me = run, { src, lines, seconds } = field.sample; let i = 0;
    audio = new Audio(src); audio.play().catch(() => { if (me !== run) return; reset(); state.textContent = '소리를 틀지 못했습니다. 다시 눌러 주세요.'; });
    dock.innerHTML = `<button class="b" data-do="reset">그만두기</button><button class="b on" data-do="finish">상담 끝</button><div class="more"><span class="src" style="color:inherit">합성 목소리입니다. 글자는 이 사이트가 같은 소리를 미리 듣고 받아 적은 것입니다.</span></div>`; fit();
    const tick = () => {
      if (me !== run) return audio.pause();
      state.textContent = `예시 상담 ${clock(audio.currentTime)} / ${clock(seconds)}`;
      while (i < lines.length && lines[i].to <= audio.currentTime + .15) { const l = lines[i++]; line(l.text, l.hits, l.at, speaker(l)); hear(l.hits, l.text, l.to, speaker(l)); }
      if (audio.ended) return finish(`예시 상담에서 ${gaji(gone())}가 나왔습니다.`);
      requestAnimationFrame(tick);
    }; tick();
  }

  /** 예시를 듣지 않고 끝난 화면부터 연다. 첫 화면 아래 글로 적어 둔 결과(scripts/pages/left.mjs)와 같은 상태다 */
  function result() { reset('sample'); field.sample.lines.forEach(l => hear(l.hits, l.text, l.to, speaker(l))); finish(`예시 상담에서 ${gaji(gone())}가 나왔습니다.`); }

  // ── 진짜 상담 듣기 ───────────────────────────
  let ear, began, look, quiet, late, table, opening = 0, full = false, muted = false;   // opening: 지금 마이크를 여는 시도의 번호
  /** 풀어서 한 말을 알아채는 점수표. 받지 못하면 낱말 규칙만으로 찾는다 */
  const sense = () => table ??= fetch(`/ear/sense/${field.id}.json`).then(r => r.ok ? r.json() : null).catch(() => { table = null; return null; });
  const hearer = () => { ear ??= wire(new Listener()); ear.words = listenFor(field); return ear; };
  /** 듣기 파일과 점수표를 받아 둔다. 다 되면 true. 받는 동안 창을 닫으면 그만둔다 */
  async function ready(again, tip = '') {   // 받는 창을 닫으면 그 자리에서 그만둔다. 받던 파일은 뒤에서 이어 받아 다음에 쓴다
    const me = ++run; hearer(); full = false;
    let shut; const closed = new Promise(r => shut = r);
    const slow = setTimeout(() => show('듣기 준비', `<h2>처음 한 번만 말 알아듣는 파일을 받습니다</h2><p>23MB입니다. 받아 두면 다음부터는 인터넷 없이도 바로 듣습니다.</p><div class="gauge"><i></i></div><p class="how">받는 중</p>${tip}`, [], { onend: () => shut(false) }), 250);
    let got; try { got = await Promise.race([Promise.all([ear.prepare(), sense()]).then(() => true), closed]); } catch {
      clearTimeout(slow); if (me !== run) return false;
      if (full) cannot('듣기를 열지 못했습니다', '메모리가 모자랄 수 있습니다. 다른 탭을 닫고 다시 누르거나, 들은 말을 손으로 눌러 지우세요.', again);
      else cannot('파일을 다 받지 못했습니다', '인터넷이 끊겼거나 저장 공간이 모자랄 수 있습니다. 다시 눌러 이어 받거나, 들은 말을 손으로 눌러 지우세요.', again);
      return false;
    }
    clearTimeout(slow); if (me !== run) return false;
    if (got && sheet.open) sheet.close(); return got;
  }
  async function listen() {
    if (!supported()) return cannot('이 브라우저는 마이크로 듣지 못합니다', '사파리나 크롬 최신판에서 열어 주세요. 그 전에는 들은 말을 손으로 눌러 지울 수 있습니다.');
    if (opening) return;   // 허락 창이 떠 있거나 파일을 여는 동안 또 눌러도 한 번만 연다
    const asked = opening = ++run; state.textContent = '마이크를 써도 되는지 물으면 [허용]을 누르세요.';
    let mic, open, before = 0; const shut = () => { mic?.getTracks().forEach(t => t.stop()); if (open) ear.close(); else if (mode !== 'listen') dark(); };   // 늦게 온 허락이 이미 듣고 있는 것을 끄지 않게 한다
    const blocked = e => cannot('마이크가 막혀 있습니다', e.name !== 'NotAllowedError' ? '다른 앱이 마이크를 쓰고 있는지 확인해 주세요.' : kakao ? '앱 안에서 연 창이라 막혔을 수 있습니다. 아래 [사파리나 크롬으로 열기]를 누르세요.' : inside ? OUT : '주소창 옆 설정에서 이 사이트의 마이크를 허용한 뒤 다시 눌러 주세요.', listen);
    // 앱 안쪽 창에서는 허락을 처음 받을 때 답이 영영 안 오기도 한다. 다시 누를 수 있게 풀어 둔다
    const slow = setTimeout(() => { if (opening === asked) opening = 0; if (asked === run) state.textContent = inside ? OUT : '아직 허락을 기다립니다. 묻는 창이 안 보이면 [마이크 켜기]를 다시 누르세요.'; }, 12000);
    try {
      try { mic = await microphone(); } catch (e) { shut(); if (asked === run) sheet.open ? state.textContent = hint : blocked(e); return; } finally { clearTimeout(slow); }   // 기다리는 사이 받은 글을 붙여 넣고 있었으면 그 창을 갈아 치우지 않는다
      if (asked !== run) return shut();   // 묻는 사이에 다른 단추를 눌렀다
      opening = asked;   // 허락이 늦게 왔어도 여는 동안에는 다시 잠근다
      open = hearer().open(mic); open.catch(() => {});   // 듣기 파일을 여는 동안 한 말도 들고 있다가 함께 듣는다
      if (!await ready(listen, `<p class="why">다 받으면 저절로 듣기 시작합니다. 폰을 탁자에 두고 ${field.other}에 이렇게 말해 두세요. “적어 두려고 켜 둘게요. 녹음은 안 합니다.”</p>`)) { shut(); if (mode === 'idle') reset(); return; }
      const at = run; await open; if (at !== run) return shut();   // 소리 장치가 켜지는 사이에 다른 일을 시작했다
      before = ear.start();
    } catch (e) { shut(); return blocked(e); } finally { if (opening === asked) opening = 0; }
    reset('listen'); began = performance.now() - before * 1000; look = finder(field.words, await sense()); quiet = performance.now(); late = 0; muted = mic.getAudioTracks()[0].muted;
    head.innerHTML = '적어 두려고 켜 두었습니다.<br>녹음은 하지 않습니다.';
    dock.innerHTML = `<button class="b on" data-do="stop">상담 끝</button><div class="more"><span class="src" style="color:inherit">“더 궁금한 거 있으세요?” 하면 굵은 글자를 물어보세요. 소리는 이 폰을 떠나지 않습니다.</span></div>`;
    fit(); const me = run;
    const tick = () => { if (me !== run) return; const t = (performance.now() - began) / 1000, still = (performance.now() - quiet) / 1000;
      state.textContent = `듣는 중 ${clock(t)}` + (muted ? '. 마이크가 잠시 막혔습니다. 전화가 끝나면 이 화면으로 돌아오세요.' : still > 40 ? '. 말소리가 안 들립니다. 폰을 조금 가까이 두세요.' : late > 8 ? '. 조금 늦게 따라가고 있습니다.' : ''); setTimeout(tick, 500); }; tick();
  }
  function wire(l) {
    l.addEventListener('progress', ({ detail: d }) => { const bar = $('.gauge i', sheet); if (bar) { bar.style.width = `${Math.min(100, d.done / d.total * 100)}%`; $('.how', sheet).textContent = `${Math.round(Math.min(1, d.done / d.total) * 100)}% 받았습니다`; } });
    l.addEventListener('opening', () => { full = true; const how = $('.how', sheet); if (how) how.textContent = '다 받았습니다. 여는 중'; });
    l.addEventListener('level', ({ detail }) => { if (mode === 'listen') stage.style.setProperty('--v', detail.toFixed(3)); });
    l.addEventListener('mute', ({ detail }) => { muted = detail; quiet = performance.now(); });
    l.addEventListener('lost', () => { if (mode === 'listen') { state.textContent = ''; stop('마이크가 끊겨 여기까지 들었습니다. 전화가 왔을 수 있습니다.'); } });
    l.addEventListener('text', ({ detail: d }) => {
      if (!d.text || !['listen', 'closing', 'feed', 'halt'].includes(mode)) return;
      quiet = performance.now(); late = mode === 'listen' ? l.sent / 10 - d.to : 0;   // 넘긴 소리와 알아들은 소리의 차이. 시계로 재면 소리 장치가 멈춘 시간까지 밀린 것으로 친다
      const hits = look(d.text); line(d.text, hits, d.at); hear(hits, d.text, d.at);
    });
    return l;
  }
  async function stop(why) {
    if (mode !== 'listen') return;
    const t = clock((performance.now() - began) / 1000); mode = 'closing'; const me = ++run; state.textContent = '마지막 말까지 알아듣는 중입니다.'; stage.style.setProperty('--v', 0);
    await ear.stop(); if (me === run) finish(why || (heard.size ? `상담 ${t} 동안 ${gone() ? gaji(gone()) + '가' : '한 가지도 안'} 나왔습니다.` : `${t} 동안 들었습니다.`));
  }

  // ── 상담이 끝난 뒤에 열었다면 ─────────────────────
  // 첫 화면에서는 [마이크 켜기]만 눈에 띄게 두고, 다른 길은 여기 모은다
  function after() {
    show('상담이 끝난 뒤', `<h2>${josa(field.doc, '이나', '나')} 통화 녹음, 기억으로 찾아 드립니다</h2><ul class="ways"><li><button class="b on" data-act="paste">받은 ${field.doc} 붙여 넣기</button><p>${josa(field.doc, '이나', '나')} 문자에 있는 말을 지우고, 없는 말만 남깁니다.</p></li>
<li><button class="b" data-act="call">통화 녹음 넣기</button><p>전화로 상담했다면 녹음 파일을 이 폰 안에서 듣습니다.</p></li><li><button class="b" data-act="hand">들은 말 손으로 지우기</button><p>기억나는 말을 눌러 지우면 못 들은 말이 남습니다.</p></li></ul>`);
    Object.assign(sheet.acts, { paste, call: anew(call), hand: anew(() => { sheet.close(); hand(); }) });
  }

  // ── 통화 녹음 넣기 ───────────────────────────
  // 이사나 장례식장은 전화로 상담할 때가 많다. 통화 녹음 파일을 마이크 대신 같은 듣기 엔진에 넣는다. 파일도 이 폰을 떠나지 않는다
  function call() {
    if (!engine()) return cannot('이 브라우저는 소리 파일을 듣지 못합니다', '사파리나 크롬 최신판에서 열어 주세요.');
    show('통화 녹음', `<h2>전화로 상담했다면 녹음 파일을 고르세요</h2><p>이 폰 안에서 듣고 글자로 바꿉니다. 파일은 어디로도 보내지 않고 남기지도 않습니다.</p><p class="why">폰의 녹음 폴더나 받은 파일에서 고르면 됩니다. m4a, mp3, wav를 엽니다. 10분 통화를 듣는 데 폰에 따라 1분에서 4분쯤 걸립니다.</p>`, [['파일 고르기', () => {
      light(); const box = document.createElement('input'); box.type = 'file'; box.hidden = true; sheet.append(box); box.oncancel = dark;   // 화면에 붙이지 않은 파일 칸은 고르는 사이 사파리가 치워 버린다(WebKit 201289)
      box.accept = 'audio/*,.m4a,.mp3,.wav,.aac,.ogg'; box.onchange = () => { if (box.files[0]) { sheet.close(); tape(box.files[0]); } }; box.click();
    }]]);
  }
  async function tape(file) {
    if (!await ready(() => tape(file))) { dark(); if (mode === 'idle') reset(); return; }
    reset('feed'); const me = run; look = finder(field.words, await sense());
    head.innerHTML = '통화 녹음을 듣고 있습니다.<br>파일은 이 폰을 떠나지 않습니다.'; state.textContent = '파일을 여는 중입니다.';
    dock.innerHTML = `<button class="b on" data-do="halt">여기까지만 듣기</button>`; fit();
    try {
      const at = await ear.feed(file, (t, all) => { if (me !== run || mode !== 'feed') return false; state.textContent = `통화 ${clock(all)} 가운데 ${clock(t)}까지 들었습니다.`; return true; });
      if (me === run && (mode === 'feed' || mode === 'halt')) finish(heard.size ? `통화 ${clock(at)} 동안 ${gone() ? gaji(gone()) + '가' : '한 가지도 안'} 나왔습니다.` : `통화를 ${clock(at)} 동안 들었습니다.`);
    } catch { dark(); if (me === run) cannot('이 파일은 열지 못했습니다', 'm4a, mp3, wav 파일인지 확인해 주세요. 아니면 폰의 녹음 앱에서 m4a로 내보낸 뒤 다시 고르세요.', call); }
  }
  function cannot(title, text, again) {
    reset(); show('듣기', `<h2>${title}</h2><p>${text}</p>`, [['들은 말 손으로 지우기', () => { sheet.close(); hand(); }], ...(kakao ? [['사파리나 크롬으로 열기', () => location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`]] : again ? [['다시 하기', () => { sheet.close(); again(); }]] : [])]);
  }
  function hand() {
    reset('hand'); head.innerHTML = '들은 말을 누르세요.<br>못 들은 말만 굵게 남습니다.'; state.textContent = '잘못 눌렀으면 한 번 더 누르세요.';
    dock.innerHTML = `<button class="b" data-do="reset">그만두기</button><button class="b on" data-do="finish">다 지웠어요</button>`; fit();
  }

  // ── 받은 글 붙여 넣기 ─────────────────────────
  /** 적어 두지 않은 상담이 있으면 거기에 보탠다. 견적서는 대개 말로 듣고 난 뒤에 온다 */
  function paste() {
    hold(); const loose = unsaved(); show('받은 글', `<h2>${josa(field.doc, '이나', '나')} 문자를 그대로 붙여 넣으세요</h2><textarea aria-label="받은 글" placeholder="${esc((field.letter || '').split('\n').slice(0, 3).join(' '))}…"></textarea><p class="why">글은 이 폰 안에서만 ${loose ? `견주고, ${whichAt(loose)}에 보탭니다. <button class="t" data-new>새 상담으로 찾기</button>` : `견줍니다. 어디로도 보내지 않습니다.${field.letter ? ' <button class="t" data-fill>예문 넣어 보기</button>' : ''}`}</p>`,
      [['안 나온 말 찾기', async () => {
        const text = $('textarea', sheet).value.trim(); if (text.length < 10) { $('.why', sheet).firstChild.data = '글을 먼저 붙여 넣으세요. 열 글자부터 찾습니다. '; return $('textarea', sheet).focus(); }
        const hits = finder(field.words, await sense(), true)(text);
        was = 0; sheet.close(); scrollTo({ top: 0, behavior: 'instant' }); reset('paste'); if (loose) { talked = loose.on || ''; restore(loose); } const before = came(); for (const b of $$('button', dock)) b.disabled = true;   // 결과가 뜰 때까지 첫 화면 단추를 재운다
        hits.forEach(h => said(h.id, null, h.phrase, h.sure, around(text, h.phrase)));
        setTimeout(() => { finish(!hits.length || !came() ? `받은 글에서 찾은 말이 없습니다. ${field.doc}의 글자가 그림이면 복사되지 않습니다.` : before ? `상담과 받은 글에서 모두 ${gaji(came())}가 나왔습니다.` : `받은 글에 ${gaji(came())}가 있었습니다.`); if (field.days?.some(d => loose?.how === tale(d))) { last = loose.how; stash(); } }, 900);   // 그날에서 옮겨 온 상담이면 그날로 도로 가져올 수 있게 둔다
      }]]);
    $('[data-fill]', sheet)?.addEventListener('click', () => { $('textarea', sheet).value = field.letter; $('.why', sheet).firstChild.data = '글은 이 폰 안에서만 견줍니다. 어디로도 보내지 않습니다. '; }); $('[data-new]', sheet)?.addEventListener('click', () => { const text = $('textarea', sheet).value; anew(() => { paste(); $('textarea', sheet).value = text; })(); });
    $('textarea', sheet).focus();
  }

  // ── 다시 여는 날 ───────────────────────────
  const KEYS = ['heard', 'fills', 'lines'], filled = v => !!v && KEYS.some(k => v[k]?.length), tale = d => `${d.name}에 묻고 적은 상담입니다.`;
  /** 답을 둘로 가른다. own: 그날만의 질문에 있는 말. 상담 때도 묻는 말이면, 말은 같아도 질문이 다르다 */
  const part = (v, d, own) => Object.fromEntries(KEYS.map(k => [k, (v[k] || []).filter(([id]) => !!d.asks?.[id] === own)]));
  /** 이 폰에서 들은 답이 있나. 달력 링크에 실려 온 말과, 그 말의 문장에 미리 적힌 값은 치지 않는다 */
  const ours = v => !!v && (!!v.lines?.length || ['heard', 'fills'].some(k => v[k]?.some(([id]) => !v.heard?.some(([i, h]) => i === id && h.lent))));
  /** [모두 보기]로 결과에 옮긴 답을 그날로 도로 가져온다. 두 자리에 두면 결과에서 고친 답을 옛 답이 덮고, 적어 둔 뒤에는 다음 업체에 붙는다. 결과에서 상담의 질문으로 들은 답은 그날만의 질문에 들은 답이 아니므로 두고 온다 */
  const fetchBack = d => {
    const v = unsaved(), key = `${field.id}/${d.id}`, own = keep.just(key); if (v?.how !== tale(d) || d.id === 'first' && (!recent(v) || filled(own))) return;   // 빈소를 정하기 전에는 그날과 결과에 답이 함께 있으면 서로 다른 장례식장의 것이다
    const come = part(v, d, false), stay = part(v, d, true); keep.setJust(key, { at: v.at, ...Object.fromEntries(KEYS.map(k => [k, [...new Map([...come[k], ...(own && !own.of && own[k] || [])])]])) }); keep.setJust(field.id, filled(stay) ? { ...v, ...stay } : null);
  };
  /** 그날에서 옮겨 온 상담을 적어 두면, 그날에 남긴 그날만의 답도 같은 업체의 기록에 적는다. made가 없으면 지우고 시작하는 것이라 그 답도 지운다 */
  const along = (made, how) => {
    for (const d of field.days || []) {
      const key = `${field.id}/${d.id}`, v = d.asks && how === tale(d) && keep.just(key); if (!filled(v) || v.of) continue;
      const own = part(v, d, true), rest = part(v, d, false); if (made && filled(own)) made = wrote(keep.save({ ...made, asked: { ...made.asked, [d.id]: own } })) || made;
      keep.setJust(key, made && filled(rest) ? { ...v, ...rest } : null);
    }
    return made;
  };
  /** 그날에 따로 남은 답이 적어 둔 그 상담의 답과 다른가. 말의 이름이 아니라 들은 답과 적은 값까지 견준다 */
  const differs = (held, v, d) => held.heard.some(([id, h]) => { if (h.lent) return false; const x = d.asks?.[id] ? (v.asked?.[d.id]?.heard || []).find(([k]) => k === id)?.[1] : v.said.includes(id) && { told: v.told?.includes(id), no: v.no?.includes(id) }; return !x || !!h.no !== !!x.no || h.told && !x.told; }) || ['fills', 'lines'].some(k => held[k]?.some(([id, x]) => !held.heard.some(([i, h]) => i === id && h.lent) && JSON.stringify(x) !== JSON.stringify(v[k]?.[id])));
  /** 그날 물어볼 말만 띄운다. 달력에 넣은 링크(?day=start)로 열었을 때도 여기로 온다. of: 그날 화면에서 고른 업체의 번호 */
  function only(d, of) {
    if (today === d) { stash(); if (whose) mine(); }   // 복사한 글을 붙이러 다른 앱에 다녀오면 쪽이 새로 열리기도 한다. 그날 들은 답도 바로 남긴다
    else {
      const past = d.id === 'first' && keep.just(`${field.id}/first`); if (filled(past) && !past.of && !recent(past) && unsaved()) { if (mode === 'day') reset(); return anew(() => { sheet.close(); only(d); })(); }   // 앞의 두 곳을 모두 적어 두지 않고 셋째 장례식장에 왔다. 답이 섞이지 않게 앞 상담부터 묻는다
      reset('day'); today = d; const list = /^(first|visit)$/.test(d.id) ? [] : keep.visits(field.id), link = query.get('day') === d.id ? carried(location.hash) : null; if (!of && !list.some(v => v.id === link?.of)) fetchBack(d); const held = keep.just(`${field.id}/${d.id}`);   // 다음 업체에 묻는 날에는 앞의 상담을 펴지 않는다
      // 어느 업체의 날인지 알면 이 폰에 적어 둔 그 상담을 편다. 달력 링크에는 말의 이름만 있어서, 적은 값은 여기에만 있다. 링크에 번호가 없으면 링크의 말을 모두 가진 상담이 하나일 때만 그것으로 본다
      const own = of ? list.filter(v => v.id === of) : !link ? list : list.filter(v => link.of ? v.id === link.of : link.said.every(id => v.said.includes(id))), [v] = own;
      // stray: 어느 업체인지 모른 채 누른 답이 이 탭에 남아 있고, 적어 둔 그 상담에는 없다. 다른 업체의 답일 수 있어 섞지 않는다
      const loose = held && !held.of, stray = v && loose && !of && differs(held, v, d);
      if (own.length === 1 && !stray) { if (loose) keep.setJust(`${field.id}/${d.id}`, { ...held, of: v.id }); unfold(whose = v, d.asks); const past = v.asked?.[d.id] || held?.of === v.id && held; if (Array.isArray(past?.heard)) restore(past, id => d.asks?.[id]); }   // 이 업체의 답으로 알아보았으면 표시를 붙인다. 안 붙이면 나중에 이름 없는 답으로 다시 나와 다음 업체에 붙는다
      else if (loose && d.id === 'first' && !recent(held) && !unsaved()) { keep.setJust(field.id, { ...held, how: tale(d), kind: 'hand' }); keep.setJust(`${field.id}/first`, null); }   // 한 시간이 지났으면 다음 장례식장일 수 있다. 앞의 답은 첫 화면의 [방금 한 상담 다시 보기]로 옮긴다
      else if (loose) restore(held); else if (link) { unfold(link, d.asks); heard.forEach(h => h.lent = true); }   // lent: 이 폰에서 들은 답이 아니라 달력 링크에 실려 온 말
    }
    const rest = left(), no = refused().filter(w => d.words.includes(w.id)); lay([['', rest.sort(rarest)], [BAD, no, '', 'near']]); items.forEach((li, id) => li.hidden = ![...rest, ...no].some(w => w.id === id));
    head.innerHTML = rest.length ? `${d.name}에 <span class="tie">물어볼 말 ${gaji(rest.length)}</span>` : `${d.name}에 물어볼 말을 다 물었습니다.`;
    const many = keep.visits(field.id).length, had = d.words.filter(id => heard.get(id)?.sure && !heard.get(id).no).length, [at] = plan([d], keep.dates(field.id)), end = at && d.last && move(at.date, d.last.after);   // end: 고른 날짜로 셈한 기한. 지났으면 지났다고 적는다
    const why = end ? end < now() ? d.last.shut : `${d.last.open.replace('{d}', day(end, end.slice(0, 4) !== now().slice(0, 4)))} 계약서에 더 이른 날짜가 적혀 있으면 그 전에 물어보세요.` : d.why;
    const unsure = !whose && d.id !== 'first' && (many > 1 || many === 1 && !!(heard.size || fills.size)), choose = `계약${signed() ? '한' : '할'} ${field.other} 고르기`, twin = also();   // unsure: 어느 업체의 날인지 모른다. 여럿을 적어 두었거나, 하나뿐이어도 그곳에서 들었는지 모르는 답이 있다. 고르기 전에 누른 답도 고른 업체의 기록에 적는다
    state.textContent = `${had ? `${whose ? `‘${whose.name}’\u2060에서 ` : ''}이미 들은 말 ${gaji(had)}는 ${d.id === 'first' ? '계약할 때 계약서에 적어 달라고 하세요' : `${signed() ? '계약서나 문자에 남아 있는지' : '계약서에 적혔는지'} 보세요`}. ` : whose ? `여기서 듣는 답은 ‘${whose.name}’\u2060에 적힙니다. ` : ''}${unsure ? `[${choose}]를 눌러야 들은 답이 그 기록에 남습니다. ` : ''}${why}`;
    // 달력 알림으로 바로 연 사람은 적어 둔 업체가 없다. 답을 하나라도 들었으면 여기서도 적어 둘 수 있게 한다. 탭을 닫으면 사라지기 때문이다
    const put = unsure ? `<button class="t" data-do="whom"><b>${choose}</b></button>` : whose && many > 1 ? `<button class="t" data-do="whom">다른 ${field.other} 고르기</button>` : !whose && (heard.size || fills.size) ? `<button class="t" data-do="keep"><b>이 ${field.other} 적어 두기</b></button>` : '', more = put + (twin ? `<button class="t" data-do="also"><b>${twin.name}에 물어볼 말</b></button>` : '');
    dock.innerHTML = rest.length ? `<button class="b" data-do="sms">문자로 묻기</button><button class="b on" data-do="askall">하나씩 묻기</button><div class="more">${put}${paper()}<button class="t" data-do="reset">${put ? '모두 보기' : '들어야 할 말 모두 보기'}</button></div>` : `${no.length < d.words.length || drafted().length ? `<button class="b" data-do="reset">처음으로</button><button class="b on" data-do="write">계약서 문장</button>` : `<button class="b on" data-do="reset">처음으로</button>`}${more && `<div class="more">${more}</div>`}`;   // 모두 불리한 답이면 계약서에 적을 문장이 없다
    fit();
  }
  /** 어느 업체인지 모른 채 들은 답을 지금 편 기록에 보탠다. 달력 링크에 실려 온 말은 고른 업체에서 들은 답이 아니다. 방금 약속받은 말은 전에 문장을 뺐더라도 다시 고른다. 값만 물은 말은 골라 둔 대로 둔다 */
  const blend = loose => {
    const lent = new Set(loose.heard.filter(([, h]) => h.lent).map(([id]) => id)), got = loose.heard.filter(([id]) => !lent.has(id)), renewed = new Set(got.filter(([, h]) => h.told || h.no).map(([id]) => id));
    restore({ heard: got, fills: [...fills, ...loose.fills.filter(([id]) => !lent.has(id)).map(([id, v]) => [id, { ...fills.get(id), ...v }])], lines: [...[...lines].filter(([id]) => !renewed.has(id)), ...loose.lines] });
  };
  /** 적어 둔 상담이 바뀌었거나 업체를 고른 뒤에 그날 화면을 다시 편다. 어느 업체의 답인지 모른 채 누른 것은 고른 업체의 기록에 적는다. 고르지 않았으면, 다른 곳을 지워 한 곳만 남았어도 거기에 붙이지 않는다 */
  function reopen(to) {
    if (today.id === 'first') return only(today);   // 빈소를 정하기 전 화면은 적어 둔 상담을 펴지 않으므로 다시 펼 것이 없다
    const d = today, of = to || whose?.id, loose = !whose && pack(); today = null; only(d, of); if (!loose || !whose) return; blend(loose); only(d);
  }
  /** 어느 업체의 날인지 적어 둔 곳에서 고른다. 거기 없는 곳과 계약했으면 이름을 적어 새로 적어 둔다 */
  function whom() {
    const all = keep.visits(field.id); show(`적어 둔 ${field.other}`, `<h2>${signed() ? '계약한' : '계약할'} 곳은 어디인가요?</h2><ul class="ways">${all.map((v, i) => `<li><button class="b" data-act="v${i}">${esc(v.name)}</button><p>${day(v.date)}에 적음</p></li>`).join('')}<li><button class="b" data-act="none">여기 없는 곳</button><p>이름을 적으면 새로 적어 둡니다.</p></li></ul>`);
    all.forEach((v, i) => sheet.acts['v' + i] = () => {
      const d = today, back = unsaved(); sheet.close(); history.replaceState(null, '', location.pathname + location.search); reopen(v.id); stash();   // 달력 링크에 실린 업체의 번호를 떼어, 새로 고쳐도 방금 고른 업체를 편다
      if (d.asks && back?.how === tale(d) && whose) { unroll(whose); blend(back); stash(); keep.setJust(field.id, null); only(d, v.id); stash(); }   // [모두 보기]로 옮겨 결과에서 들은 답도 같은 업체의 것이다. 상담의 질문에 들은 답이라 그날이 아니라 상담의 기록에 보탠다
    });
    sheet.acts.none = () => {   // 펴 놓은 업체의 답은 새 업체의 것이 아니므로 그날 화면을 처음부터 편다. 링크에 실린 번호가 이 폰에 없는 것이면 떼지 않는다. 다른 폰에서 만든 알림이라 그 번호로 적는다
      if (whose || all.some(v => v.id === carried(location.hash)?.of)) history.replaceState(null, '', location.pathname + location.search);
      if (whose) { const d = today; leave(whose.id); today = whose = null; only(d, '-'); } acts.keep();
    };
  }
  /** 그날 화면에서 [모두 보기]. 어느 업체인지 모른 채 들은 답이 있으면 첫 화면이 아니라 그 답의 결과로 옮긴다. 첫 화면으로 가면 답이 하나도 안 보이고, 거기서 적어 두면 빠진다. 그날만의 질문에 들은 답은 그날에 남긴다. 적어 두지 않은 다른 상담이 있으면 섞지 않는다 */
  const carry = () => {
    const d = today, back = unsaved(); if (!d || whose || back && !(d.asks && back.how === tale(d))) return false;   // back: 그날로 돌아올 때 결과에 두고 온 답
    const all = pack(), go = part(all, d, false), stay = part(all, d, true); if (back) for (const k of KEYS) go[k] = [...new Map([...back[k], ...go[k]])];
    if (!ours(go)) return false;
    keep.setJust(`${field.id}/${d.id}`, filled(stay) ? { ...all, ...stay } : null); recall({ ...all, ...go, how: tale(d), kind: 'hand' }); finish(tale(d)); return true;
  };
  /** 그날의 말을 이미 다 물었나. 그날만의 질문은 상담이 아니라 그날 들은 답에서 찾는다 */
  const covered = d => { const got = (whose ? whose.asked?.[d.id] : keep.just(`${field.id}/${d.id}`))?.heard || []; return d.words.every(id => got.some(([i]) => i === id) || !d.asks?.[id] && whose?.said.includes(id)); };
  /** 오늘이 그날인 다른 날. 이사 전날에 계약하면 계약하는 날과 이사 전날이 겹친다. 하나를 다 물었으면 다른 날로 가는 단추를 둔다 */
  const also = () => coming().find(x => x.date === now() && x.id !== 'visit' && x.id !== today?.id && !covered(x));
  /** 고른 업체를 그대로 데리고 다른 날로 간다. 그날 어느 업체의 답인지 모른 채 눌러 둔 것이 있으면 데려가지 않는다. 그 답이 덮이지 않게, 그 화면에서 업체를 고르면 합친다 */
  const cross = () => { const d = also(); if (!d) return only(today); const held = keep.just(`${field.id}/${d.id}`); only(d, filled(held) && !held.of ? '' : whose?.id); };
  /** 어느 업체의 답인지 모른 채 그날에 남아 있는 답. 결과로 옮기지 못한 것(그날만의 질문, 적어 두지 않은 다른 상담이 있을 때)이라 첫 화면에 돌아갈 단추를 둔다 */
  const heldDay = () => field.days?.find(d => { const v = keep.just(`${field.id}/${d.id}`); return ours(v) && !v.of; });
  const box = $('#again'), dated = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 10), now = () => dated(Date.now());
  const week = date => '일월화수목금토'[new Date(date + 'T00:00:00Z').getUTCDay()], coming = () => box ? plan(field.days, { ...(query.get('day') === 'visit' && { visit: now() }), ...keep.dates(field.id) }).filter(d => d.date >= now()).sort((a, b) => a.date < b.date ? -1 : 1) : [];
  const picked = (from = box) => Object.fromEntries($$('input[type=date]', from).filter(i => i.value).map(i => [i.name, i.value]));
  /** 이 상담에서 나왔거나 약속받았거나 불리한 답을 들은 말. 달력의 물어볼 말에서 빼고 따로 적는다. 첫 화면에서 넣을 때는 적어 둔 곳이 하나면 그 상담으로 셈한다. 예시 상담은 내 상담이 아니므로 치지 않는다 */
  const known = () => {
    const list = keep.visits(field.id), v = mode === 'done' ? null : whose || (list.length === 1 ? list[0] : null), how = (no, told) => no ? 'no' : told ? 'told' : 'said';
    const had = v ? v.said.map(id => [id, how(v.no?.includes(id), v.told?.includes(id) || v.fills?.[id])]) : mode === 'done' && kind !== 'sample' ? [...heard].filter(([, h]) => h.sure).map(([id, h]) => [id, how(h.no, h.told || fills.has(id))]) : [];
    return Object.assign(new Map(had), { of: v?.id || mode === 'done' && saved?.id });
  };
  const ahead = from => plan(field.days, picked(from)).filter(d => d.date > now() || d.date === now() && new Date().getHours() < 9);   // 알릴 아침 9시가 이미 지난 날은 달력에 넣지 않는다
  function dates(save) {
    for (const i of $$('input[type=date]', box)) i.classList.toggle('set', !!i.value);
    const chosen = picked(), list = ahead(), loose = unsaved(), none = !Object.keys(chosen).length ? '날짜를 하나 이상 고르세요.' : chosen.visit === now() && mode === 'idle' && !(loose && recent(loose)) ? '오늘이면 첫 화면의 [하나씩 묻고 적기]를 누르세요.' : '알려 줄 아침 9시가 모두 지났습니다.'; if (save) wrote(keep.setDates(field.id, chosen));
    for (const li of $$('[data-day]', box)) {
      const d = list.find(x => x.id === li.dataset.day), link = $('.google', li), gone = !d && plan(field.days, chosen).find(x => x.id === li.dataset.day);
      const out = $('output', li), x = d || gone, end = x?.last && move(x.date, x.last.after);
      if (out) out.textContent = x ? `${d ? `${day(d.date, true)}(${week(d.date)}) 아침 9시에 알립니다.` : `${day(gone.date, true)} 아침 9시는 이미 지났습니다.`}${end ? ` ${end < now() ? x.last.shut : x.last.open.replace('{d}', day(end))}` : ''}` : out.dataset.empty;
      link.hidden = !d; link.onclick = null; if (d) (link.onclick = () => { link.href = google(d, field, location.origin, known()); })();   // 누르는 그때 물어볼 말을 다시 추린다
    }
    $('[data-do=calendar]', box).disabled = !list.length; $('.put .src', box).textContent = list.length ? `달력 앱에서 여는 파일 하나를 내려받습니다. 알림 ${list.length}번이 들어 있습니다.` : none; shelf(); return none;
  }
  function calendar() {
    const list = ahead(), a = document.createElement('a'); if (!list.length) return;
    a.href = URL.createObjectURL(new Blob([ics(list, field, location.origin, known())], { type: 'text/calendar;charset=utf-8' })); a.download = `안나온말-${field.name}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    $('.put .src', box).textContent = '내려받은 파일을 열면 달력 앱에 물어볼 날이 들어갑니다. 안 열리면 날짜 밑의 [구글 달력에 넣기]를 누르세요.';
  }
  /** 첫 화면 아래의 글 단추 자리는 하나다: 방금 한 상담, 고른 날, 날짜 고르기의 차례로 쓴다. 적어 둔 상담이 있으면 [예시 상담 틀기] 자리가 그리로 가는 단추가 된다 */
  function shelf() {
    const b = $('[data-do=shelf]', dock); if (!b) return; const n = keep.visits(field.id).length, far = !n && keep.last(), next = coming()[0], loose = unsaved(), two = $('[data-do=sample], [data-do=mine]', dock);
    const again = $('[data-do=just]', dock), held = !loose && heldDay(); again.hidden = !held && (!loose || next?.id === 'visit' && next.date === now() && !recent(loose)); if (loose || held) again.textContent = loose ? `${which(loose)} 다시 보기` : `${held.name}에 들은 답 보기`;   // 상담받는 날이면 며칠 묵은 상담보다 오늘 물을 말이 먼저다
    b.hidden = !again.hidden || !next && !field.days?.some(d => d.id === 'visit'); b.textContent = !next ? '상담받는 날 달력에 넣기' : next.id === 'visit' ? next.date === now() ? '하나씩 묻고 적기' : `상담받는 날 ${day(next.date)}` : `${next.date === now() ? '오늘' : `${day(next.date)}에`} 물어볼 말`;
    if (two && (n || far)) { two.dataset.do = 'mine'; two.dataset.go = far ? `/${far.field}/` : ''; two.innerHTML = `적어 둔 상담 <small>${far ? `${$(`.bar a[href="/${far.field}/"]`)?.textContent || ''} ` : ''}${places(n || far.n)} 보기</small>`; }
  }

  /** 쪽을 벗어났거나 새로 고쳤어도 방금 끝난 상담을 그대로 다시 연다 */
  function just() {
    const v = keep.just(field.id), held = !unsaved() && heldDay(), key = held && `${field.id}/${held.id}`; if (held) { keep.setJust(key, { ...keep.just(key), at: Date.now() }); only(held); }   // 보겠다고 눌렀으면 한 시간이 지난 답도 그대로 편다
    else if (v) { recall(v); finish(v.how); }
  }
  /** 날짜를 고르는 창. 칸은 아래 절의 것을 그대로 옮겨 온다 */
  function when() {
    const own = {}; for (const w of field.words) for (const [i, k] of Object.entries(w.write.dates || {})) { const v = String(fills.get(w.id)?.[i] || '').slice(0, 10); if (v && kind !== 'sample') own[k] = v; }   // 지금 연 상담의 문장에 적은 날짜가 먼저다. 다른 업체에 적은 날짜가 들어가지 않게 한다
    const rows = $$('.when label', box).map(l => { const i = $('input', l), at = own[i.name] || i.value; return `<li><label>${esc(l.firstChild.data.trim())} <input type="date" max="9999-12-31" name="${i.name}" value="${at}"${at ? ' class="set"' : ''}></label></li>`; });
    show('달력에 넣기', `<h2>날짜를 고르면 물어볼 날 아침 9시에 알려 줍니다</h2><ul class="ways dates">${rows.join('')}</ul><p class="why">고른 날짜는 이 폰 안에서만 씁니다. 달력 앱에서 여는 파일 하나를 내려받습니다.</p>`, [['달력에 넣기', () => {
      for (const i of $$('input', sheet)) $(`input[name=${i.name}]`, box).value = i.value; const none = dates(true);
      if ($('[data-do=calendar]', box).disabled) return $('.why', sheet).textContent = none;
      calendar(); const list = ahead();   // 앱 안에서 연 창은 파일을 못 내려받기도 한다. 구글 달력으로 가는 길을 바로 옆에 둔다
      show('달력에 넣기', `<h2>내려받은 파일을 열면 달력에 들어갑니다</h2><p class="why">${inside ? '이 창에서는 파일이 안 내려올 수 있습니다.' : '파일이 안 열리면'} 구글 달력에 하나씩 넣으세요.</p><ul class="ways put-on">${list.map(d => `<li><a class="b" target="_blank" rel="noopener" href="${esc(google(d, field, location.origin, known()))}">${d.date.slice(0, 4) === now().slice(0, 4) ? '' : `${d.date.slice(0, 4)}년 `}${day(d.date)} ${d.name}<small>구글 달력에 넣기</small></a></li>`).join('')}</ul>`, [['끝', () => sheet.close()]]);
    }]]);
    const why = $('.why', sheet), first = why.textContent; $('.dates', sheet).addEventListener('change', e => { e.target.classList.toggle('set', !!e.target.value); const n = ahead(sheet).length; why.textContent = n ? `알림 ${n}번을 넣습니다. ${first}` : first; });
  }
  function etc() {
    show('더 보기', `<ul class="ways">${box ? `<li><button class="b on" data-act="when">물어볼 날 달력에 넣기</button><p>${field.days.filter(d => d.of).slice(0, 2).map(d => d.name).join(', ')}처럼 물어볼 말이 따로 있는 날 아침 9시에 알려 줍니다.</p></li>` : ''}
<li><button class="b" data-act="card">그림으로 보내기</button><p>함께 결정할 사람에게 결과를 보냅니다.</p></li>
<li><button class="b" data-act="all">${whole ? '안 나온 말만 보기' : '나온 말 확인하기'}</button><p>${whole ? '나온 말을 다시 뺍니다.' : '말만 나오고 답은 못 들었으면 되살립니다.'}</p></li>
<li><button class="b" data-act="reset">처음으로</button><p>첫 화면으로 갑니다.${saved ? ' 적어 둔 상담도 거기서 다시 엽니다.' : kind === 'sample' || !heard.size ? '' : unsaved() ? ' 이 탭을 닫기 전에는 [방금 한 상담 다시 보기]로 다시 엽니다.' : ' 이 브라우저는 저장을 막아 적은 답이 지워집니다.'}</p></li></ul>`);
    Object.assign(sheet.acts, { when, card, all: () => { sheet.close(); all(); }, reset: () => { sheet.close(); reset(); } });
  }

  /** 나온 말로 지운 것까지 한 화면에 놓는다. 손님이 묻기만 했거나 나중에 알려 준다고 한 말도 나온 말로 지워지므로 여기서 되살린다 */
  function all(stay) { if (whole) return finish(last); whole = true; change(() => { sort(true); items.forEach((li, id) => { li.hidden = false; if (heard.get(id)?.sure) li.style.width = ''; }); stage.classList.add('whole'); }); if (stay !== true) setTimeout(() => $$('.cut', stage).at(-1)?.scrollIntoView({ block: 'center' }), 400); }

  // ── 안 나온 말로 하는 일 ────────────────────────
  /** 조항 뒤에 붙이는 말. 이미 계약한 뒤에는 계약서에 적으라고 하지 않는다 */
  const binds = w => { const s = w.clause.law || w.clause.then || field.form.binds; return signed() ? s.replace('계약서에 따로 적어 두어야 확실합니다', '그러겠다는 답을 문자로 받아 두세요') : s; };
  const basis = w => `${w.clause ? `${field.form.short} ${w.clause.art}. ${w.clause.text} ${w.clause.art === '전문' ? '' : binds(w) + ' '}` : w.why ? w.why + ' ' : ''}${basket()} ${total()}편 가운데 ${w.now ? `${w.now}편에${w.now / total() > .12 ? '' : '만'} 이런 말이 나옵니다` : '이런 말이 나온 답은 한 편도 없습니다'}(출처 ${busy() ? 'GenRank.com' : `<a href="${$('.from', stage).href}">GenRank.com</a>`}, ${span(field.weeks).replace('~', '\u2060~')}).${busy() ? '' : ` <a href="/${field.id}/${w.id}/">근거 읽기</a>`}`;   // 듣는 중에는 떠나는 길을 두지 않는다
  /** 물을 문장. 계약한 뒤의 날에는 그날에 맞는 문장이 따로 있다(content의 days.asks) */
  const that = w => today?.write?.[w.id], script = w => that(w) || sentence(w.write, fills.get(w.id)), hollow = w => that(w) ? 0 : empty(w.write.text, fills.get(w.id));   // that: 그날에 맞는 문장(content의 days.write). script: 업체에 보낼 문장. hollow: 거기 남은 빈칸의 수
  const wording = w => today?.asks?.[w.id] || w.ask, asked = w => `<p class="ask old">“${wording(w)}”</p>`, question = w => `${asked(w)}${others(w)}<p class="why">${basis(w)}</p>`;
  /** 같은 질문에 이미 들은 답. 지금 이 업체 앞에서 펴는 화면이므로 어느 업체의 답인지는 적지 않는다. 계약한 뒤에는 계약한 그 업체의 답만 보인다. 어느 업체인지 모르면 한 곳만 적어 두었을 때 보인다 */
  const others = w => { const list = kind === 'sample' ? [] : signed() && whose ? [whose] : keep.visits(field.id).filter(v => ![saved?.id, whose?.id].includes(v.id)), says = signed() && list.length > 1 ? [] : [...new Set(list.map(v => keep.stood(v, w)).filter(Boolean))]; return says.length ? `<p class="why other">${mode === 'done' || whose && !signed() ? `다른 ${field.other}에서` : '적어 둔 상담에서'} 들은 답: ${says.map(s => `<b>${esc(s)}</b>`).join(', ')}</p>` : ''; };
  /** 그 말이 든 문장과 바로 다음 말. 어떤 말이 걸렸는지 밑줄로 보인다 */
  const quote = h => { const say = (html, who) => `${who ? `<b>${who}</b> ` : ''}“${html}”`; return `<span class="heard">${say(esc(h.row || h.phrase).replace(esc(h.phrase), m => `<mark>${m}</mark>`), h.who)}${h.next ? `<br>${say(esc(h.next.row), h.next.who)}` : ''}</span>`; };
  const trace = h => h.phrase ? `${h.at != null ? `${clock(h.at)}에 이렇게 들려서` : '받은 글에 이렇게 적혀 있어'} 지웠습니다. ${quote(h)}` : '나온 말로 지워 두었습니다. ';
  const doubt = h => `<p class="why">${h.phrase ? `${h.at != null ? `${clock(h.at)}에 이렇게 들렸습니다.` : '받은 글에 이렇게 적혀 있습니다.'} ${quote(h)}` : '비슷한 말만 나왔습니다. '}이 말이었나요?</p>`;
  const itwas = id => { const h = heard.get(id); said(id, h.at, h.phrase, true, h.row); Object.assign(heard.get(id), { who: h.who, next: h.next, late: false }); };
  /** 업체의 대답은 셋 가운데 하나다: 그러겠다고 했거나, 불리한 답이거나, 아직 답이 없거나. 단추 이름은 질문에 맞춘다(content의 reply). 값이나 사람을 물은 말은 들은 답을 적으면 되므로 단추가 하나고, 약속으로 치지 않는다 */
  const reply = (w, done, at = {}) => {
    const [no, yes] = !today?.asks?.[w.id] && w.reply || ['안 된대요', '약속받았어요'];   // 그날만의 질문에는 그 말의 단추 이름(‘30일 안이래요’)이 맞지 않는다
    /** 좋은 답을 들으면 그 말의 문장에 들은 값을 바로 적는다. 대답만으로 문장이 다 차거나, 대답으로는 알 수 없는 값(content의 write.later)이면 지나간다 */
    const good = sure => () => {
      const h = heard.get(w.id), before = h && { ...h }, had = fills.get(w.id), line = lines.get(w.id), days = box && kind !== 'sample' ? Object.values(w.write.dates || {}).map(k => $(`input[name=${k}]`, box)).filter(Boolean).map(i => [i, i.value]) : [];   // days: 이 문장의 날짜가 옮겨 갈 달력 칸과 거기 있던 날짜
      if (sure) answer(w.id, 'told'); else { said(w.id, null, ''); const h = heard.get(w.id); h.late = true; delete h.lent; } stash(); const hole = !today?.asks?.[w.id] && empty(w.write.text, fills.get(w.id)), bare = `‘${w.word}’ 문장을 빈칸째 골라 두었습니다.`;
      const note = !sure ? `‘${w.word}’, 답을 들은 말로 옮겼습니다. ${signed() ? '문자로 보내려면' : '계약서에 넣으려면'} [계약서 문장]\u2060에서 고르세요.` : hole ? bare : `‘${w.word}’ 문장을 ${signed() ? '문자로 보낼' : '계약서에 넣을'} 것으로 골라 두었습니다.`; if (w.write.later || !hole) return done(note);
      const undo = () => { if (days.length) { days.forEach(([i, v]) => i.value = v); dates(true); } unsaid(w.id); if (before) restoreOne(w.id, before); if (had) fills.set(w.id, had); if (line != null) lines.set(w.id, line); stash(); if (at.back) at.back(); else { one(w); sheet.onend = settle; } };
      blank(w, some => done(some ? `‘${w.word}’에 ${value(w) ? `적은 답: ${esc(value(w))}` : '들은 답을 적었습니다.'}` : note), { ...at, back: undo });
    };
    return no ? [[no, () => { answer(w.id, 'no'); stash(); done(`‘${w.word}’, ${no.replace(/대요$/, '다고').replace(/래요$/, '라고')} 적었습니다.`); }], [yes, good(true)]] : [[yes, good(false)]];
  };
  /** 계약한 뒤에는 다른 업체와 견줄 수 없다 */
  const signed = () => today && !/^(first|visit|sign)$/.test(today.id);
  // ── 계약서 문장의 빈칸 ─────────────────────────
  // 문장이 곧 서식이다. 빈칸은 문장 안에서 바로 적고, 고르는 칸은 종이 계약서에서처럼 맞는 쪽을 누르면 나머지에 줄이 그어진다
  const PAD = { num: ['decimal', 2.7], money: ['numeric', 6.6], text: ['text', 7.4], date: ['', 8.9], when: ['', 12.8] }, tied = (list, i) => i && list[i - 1].kind, cut = s => /^(\S*)([\s\S]*)$/.exec(s).slice(1);   // cut: 빈칸에 바로 붙는 말(‘%로’, ‘원은’)과 그 뒤
  const flat = list => list.flatMap((p, i) => typeof p === 'string' ? tied(list, i) ? cut(p) : [p] : p.options ? p.options.flatMap(o => flat(o.own)) : []);
  const wide = (g, v) => `${Math.max(PAD[g.kind][1], [...v].reduce((n, c) => n + (c > '\u2e80' ? 1 : .6), .9)).toFixed(1)}em`, value = w => brief(w.write, fills.get(w.id));
  /** 표준계약서의 한도를 벗어나게 적었으면 알릴 말 */
  const share = x => `적은 대로면 전체의 ${x.now}입니다.`, far = (w, live) => excess(w.write, fills.get(w.id)).filter(x => !live || !x.now), beyond = (w, live) => [...new Set(far(w, live).map(x => w.write.law?.[x.i]?.[1] || `${x.now ? `${share(x)} ` : ''}${field.form.short} ${w.clause.art}에는 ${x.n}${x.how === '이하' ? '까지로' : '으로'} 되어 있습니다.`))].join(' ');
  /** 되물을 말을 맨 위에 크게 적었을 때는 셈한 값만 문장 밑에 적는다 */
  const much = (w, live) => far(w, live).filter(x => x.now).map(share).join(' ');
  /** 한도를 벗어난 값을 들은 그 자리에서 되물을 말 */
  const protest = (w, live) => { const [x] = far(w, live); return x ? w.write.law?.[x.i]?.[0] || `${field.form.short}에는 ${x.n}${x.how === '이하' ? '까지던데요' : '이던데요'}?` : ''; };
  /** 나눠 내는 값을 더해 본다. 비율은 100%가 되는지, 금액은 견적과 맞는지. low: 비율이나 만 단위로 듣고 ‘10’, ‘30’만 적었다. 폰의 숫자 자판에는 ‘%’와 ‘만’이 없다 */
  const added = (w, live) => {
    const { sum, cap, names } = w.write, v = fills.get(w.id) || {}, low = !live && slots(w.write.text).find(g => g.kind === 'money' && /^\d{1,3}원$/.test(money(v[g.i] || '')));
    if (low) return `${money(v[low.i])}으로 적혔습니다. 0까지 모두 적고, 몇 %로 들었으면 얼마인지 물어보세요.`;
    if (sum?.some(i => /[원만억]/.test(v[i]))) return '이 칸에는 비율을 적습니다. 전체의 몇 %인지 물어보세요.';
    if (sum?.some(i => parseFloat(v[i]) > 100)) return '100%를 넘습니다. 전체의 몇 %인지 물어보세요.';
    const n = Math.round(sumOf(sum || (cap?.of.length > 1 ? cap.of : []), v, sum && rate) * 10) / 10;
    return !n || sum && (live || n === 100) ? '' : sum ? `${josa(sum.map(i => names[i]).join(', '), '을', '를')} 더하면 ${n}%입니다.` : `더하면 ${money(n)}입니다.`;
  };
  function blanks(w) {
    if (that(w)) return `<p class="fill" data-id="${w.id}">${esc(that(w))}</p><p class="over" role="status"></p>`;
    const v = fills.get(w.id) || {}, near = (s, last) => { const all = typeof s === 'string' ? (last ? s.replace(/\([^()]*\)/g, '') : s).split(/[.,:](?=\s|$)/).map(x => x.trim()) : ['']; return last ? all.filter(Boolean).at(-1) || '' : all[0]; };   // 빈칸 바로 앞뒤의 말. 화면 읽기 프로그램이 읽을 칸 이름이 된다
    const draw = (list, way, lead = '') => list.map((p, i) => {
      const say = s => way ? `<label for="${way}">${esc(s)}</label>` : `<i>${esc(s)}</i>`, next = typeof list[i + 1] === 'string' ? cut(list[i + 1])[0] : null; if (typeof p === 'string') return say(tied(list, i) ? cut(p)[1] : p);
      const before = list[i - 1], front = near(typeof before === 'string' && tied(list, i - 1) ? cut(before)[1] : before, true) || lead, name = esc(`${front} 빈칸 ${near(list[i + 1])}`.trim());
      if (p.options) return `<span role="radiogroup" aria-label="${name}">(${p.options.map((o, k) => { const id = `g-${w.id}-${p.i}-${k}`; return `<span class="way${p.on ? o === p.on ? ' on' : ' off' : ''}"><input type="radio" id="${id}" name="g-${w.id}-${p.i}" data-i="${p.i}" value="${esc(o.name)}"${o === p.on ? ' checked data-was="1"' : ''}${typeof o.own[0] === 'string' ? '' : ` aria-label="${esc(o.name)}"`}>${draw(o.own, id, front)}</span>`; }).join(' / ')}</span><span class="tie">)${next == null ? '' : say(next)}</span>`;
      const [pad] = PAD[p.kind], now = v[p.i] || '', tip = w.write.tips?.[p.i] ? `예: ${w.write.tips[p.i]}` : ''; return `<span class="tie">${p.wrap ? '(' : ''}<span class="slot" style="width:${wide(p, now || tip)}"><input class="gap" type="${{ date: 'date', when: 'datetime-local' }[p.kind] || 'text'}" data-i="${p.i}" value="${esc(now)}" aria-label="${name}"${tip && ` placeholder="${tip}"`}${p.kind === 'date' ? ' max="9999-12-31"' : p.kind === 'when' ? ' max="9999-12-31T23:59"' : ''}${pad && ` inputmode="${pad}" maxlength="60"`} autocomplete="off" enterkeyhint="next"></span>${p.wrap ? ')' : ''}${next == null ? '' : say(next)}</span>`;
    }).join('');
    return `<p class="fill" data-id="${w.id}">${draw(compose(w.write.text, v))}</p><p class="over" role="status">${[beyond(w), added(w)].filter(Boolean).join(' ')}</p>`;
  }
  /** 문장에 적은 날짜는 달력에 넣을 날짜이기도 하다(content의 write.dates). 두 번 고르지 않게 그 칸에도 넣어 둔다 */
  function remind(w, g, value, old = '') { const key = w.write.dates?.[g.i], i = key && box && $(`input[name=${key}]`, box), date = value.slice(0, 10); if (!i || kind === 'sample' || !date && i.value !== old.slice(0, 10)) return ''; i.value = date; dates(true); return !date ? '' : `${today ? '아래 ‘이런 날 다시 여세요’' : '[더 보기]의 [물어볼 날 달력에 넣기]'}에도 이 날짜를 넣어 두었습니다.`; }
  /** 적는 대로 뒤에 오는 조사를 맞추고, 큰 금액은 읽어 주고, 한도를 벗어나면 알리고, 적은 값을 남긴다. ask가 있으면 한도를 알리는 대신 맨 위의 질문을 되물을 말로 바꾼다 */
  function filling(done = () => {}, ask) {
    const on = (type, act) => $('.body', sheet).addEventListener(type, e => { const row = e.target.closest('.fill'); if (row) act(e.target, row, words.get(row.dataset.id)); });
    const renew = (el, row, w) => {
      const v = { ...fills.get(w.id) }, old = v[el.dataset.i], g = slots(w.write.text).find(g => g.i === +el.dataset.i), way = el.closest('.way'), pick = way && $('[type=radio]', way);
      if (g.kind === 'money' && el.selectionStart === el.value.length && /^[\d,]+$/.test(el.value)) el.value = el.value.replace(/,/g, '').replace(/\B(?=(\d{3})+$)/g, ',');   // 0을 세기 쉽게 쉼표를 찍는다
      if (el.type === 'radio' ? el.checked : el.value.trim()) v[g.i] = el.value; else delete v[g.i];
      if (pick && el !== pick && el.value.trim()) { pick.checked = true; v[pick.dataset.i] = pick.value; }   // 갈래 안의 빈칸을 적으면 그 갈래를 고른 것이다
      Object.keys(v).length ? fills.set(w.id, v) : fills.delete(w.id); delete heard.get(w.id)?.lent; if (el.type !== 'radio') el.parentNode.style.width = wide(g, el.value || el.placeholder || '');
      const says = flat(compose(w.write.text, v)); $$('i, label', row).forEach((s, i) => s.textContent = says[i].replace(GLUE, ')\u2060'));
      for (const box of $$('.way', row)) { const r = $('[type=radio]', box), any = v[r.dataset.i]; box.classList.toggle('on', r.checked); box.classList.toggle('off', !!any && !r.checked); }
      const read = g.kind === 'money' ? money(el.value) : ''; note(row, w, [/[만억조]/.test(read) ? `읽으면 ${read}입니다.` : '', remind(w, g, el.value, old)], el.matches('.gap')); sheet.onend ||= settle; stash(); done(w, el.matches('.gap')); above();
    };
    /** 문장 밑의 한 줄. live: 칸에 적는 중 */
    const note = (row, w, more = [], live) => row.nextElementSibling.textContent = [ask ? much(w, live) : beyond(w, live), ...more, added(w, live)].filter(Boolean).join(' ');
    on('input', renew); on('focusout', (el, row, w) => { if (el.matches('.gap')) setTimeout(() => { if (!row.isConnected) return; if (!w.write.dates) note(row, w); done(w); }, 250); }); on('click', (el, row, w) => { if (el.type !== 'radio') return; if (el.dataset.was) { el.checked = false; renew(el, row, w); } $$(`[name="${el.name}"]`, row).forEach(r => r.checked ? r.dataset.was = 1 : delete r.dataset.was); });   // 고른 것을 한 번 더 누르면 풀린다
  }
  /** 셈해야 아는 한도(계약금이 전체의 10%)를 넘겼으면 첫 [끝]에서는 알리기만 하고, 한 번 더 누르면 닫는다. 이런 한도는 칸을 떠나야 셈하는데, 마지막 칸을 적고 바로 [끝]을 누르면 볼 새도 없이 닫힌다.
   *  [알렸다고 적기, 단추가 할 일, 지금 넘겼는가]를 돌려준다 */
  const gate = (w, go, tell) => {
    let at = 0; const over = live => !!much(w, live), seen = () => { at = over() ? at || performance.now() : 0; };
    return [seen, () => { const now = over() && (!at || performance.now() - at < 700); seen(); if (!now) return go(); tell?.(); $('#q', sheet)?.focus({ preventScroll: true }); }, over];
  };
  /** 좋은 답을 들은 바로 그때, 그 말의 문장에 들은 값을 적는다. 숫자까지 들어야 약속이다. 큰 글자는 빠진 값을 되묻는 말이라(content의 write.then), 못 들었으면 그대로 읽어 묻는다 */
  function blank(w, done, { side = '', last = true, lone = !side, back, onend = settle } = {}) {
    const h = heard.get(w.id), set = implied(w.write), first = w.write.then, some = () => Object.entries(fills.get(w.id) || {}).some(([i, v]) => set[i] !== v), go = live => some() ? over(live) ? last ? '그대로 두고 끝' : '그대로 두고 다음' : last ? '끝' : '다음 질문' : lone ? '비워 두기' : last ? '비워 두고 끝' : '비워 두고 다음', [seen, leave, over] = gate(w, () => done(some()), () => paint());
    show(w.word, `${h?.phrase ? `<p class="why">${quote({ ...h, next: null })}</p>` : ''}<p class="ask${first ? '' : ' old'}" aria-live="polite">“${first || wording(w)}”</p>${blanks(w)}`, [['뒤로', back], ['', leave]], { side, onend });
    const ask = $('.ask', sheet), was = ask.textContent, paint = (_, live) => { const b = $$('.acts .b', sheet).at(-1), say = protest(w, live); if (!b || !ask.isConnected) return; put(b, go(live)); b.classList.toggle('on', some()); put(ask, say ? `“${say}”` : was); ask.classList.toggle('old', !first && !say); if (!live) seen(); };
    filling(paint, true); paint(); $('.over', sheet).textContent = [much(w), added(w)].filter(Boolean).join(' '); const cell = gaps(w.write.text, fills.get(w.id)).find(g => !fills.get(w.id)?.[g.i]); if (/^(num|money)$/.test(cell?.kind)) $(`.gap[data-i="${cell.i}"]`, sheet).focus({ preventScroll: true });   // 숫자는 두세 번이면 다 적으므로 자판을 함께 띄운다. 날짜나 글은 먼저 되묻고 나서 적게 둔다
  }

  /** 불리한 답을 들은 말에서 할 일. 조항이 업체 말을 뒤집지 못하는 말은 조항을 내밀라고 하지 않는다(content의 refused). 업체에 보여 주는 화면이므로 다른 곳에 물어보라는 말은 달리 할 일이 없을 때만 적는다 */
  const advice = w => { const first = w.refused ?? (w.clause ? '아래 조항을 보여 주며 한 번 더 물으세요.' : ''); return [first, signed() ? `${first && '그래도 안 되면 '}1372 소비자상담센터에 물어보세요.` : first ? '' : `다른 ${field.other}에도 물어 답을 견주세요.`].filter(Boolean).join(' '); };
  function one(w) {
    const h = heard.get(w.id), pressed = h && (h.told || h.no || h.late), can = reply(w, end, { onend: settle }), again = [pressed ? '답 지우기' : '되살리기', b => { const t = performance.now(); if (fills.has(w.id) && !(t - b.dataset.sure > 500)) { b.dataset.sure ??= t; b.textContent = '한 번 더 누르면 지웁니다'; return; } unsaid(w.id); stash(); end(); }], some = gaps(w.write.text).length, [seen, leave, over] = gate(w, end, () => check()), check = (_, live) => { const b = $$('.acts .b', sheet).at(-1); if (b) put(b, h.told || h.late || fills.has(w.id) ? over(live) ? '그대로 두고 끝' : '끝' : '그대로 두기'); if (!live) seen(); };   // 적은 값은 되돌릴 수 없으므로 한 번 더 눌러야 지운다
    const from = h?.of ? others(w) ? '' : `지난 상담에서 ${h.sure ? '나온' : '비슷하게만 들린'} 말입니다. ` : h ? `예시 상담 ${clock(h.at)}에 ${h.sure ? '나온' : '비슷하게 들린'} 말입니다. ` : '';
    if (mode === 'sample') return show(w.word, `${asked(w)}<p class="why">${from}${basis(w)}</p>`, [['닫기', () => sheet.close()]]);
    if (mode === 'idle') {   // 마이크 없이도 여기서 바로 묻고 적는다. 방금 끝났는데 적어 두지 않은 상담이 있으면 거기에 이어 적는다
      const held = unsaved(), loose = held && recent(held) ? held : null, start = act => () => { if (loose) recall(loose); else { reset('hand'); last = '마이크 없이 묻고 적은 상담입니다.'; mode = 'done'; } was = 0; scrollTo({ top: 0, behavior: 'instant' }); sheet.onend = settle; act(); };
      if (loose?.heard.some(([id]) => id === w.id)) { calm = true; recall(loose); finish(last); calm = false; return one(w); }   // 이미 답을 들은 말이면 그 상담을 펴고 적은 답을 보인다
      show(w.word, `${asked(w)}${others(w)}<p class="why">${from}${basis(w)}</p><p class="why">${field.other}에 묻고 ${can.length < 2 ? '답을 들으면' : '들은 대답을'} 누르세요. ${loose ? `${which(loose)}에 이어 적습니다. <button class="t" data-new>새 상담으로 적기</button>` : `${held || keep.visits(field.id).length ? '새 상담으로' : '이 창에'} 적습니다.`}</p>`, can.map(([name, act]) => [name, loose ? start(act) : anew(start(act))]));
      $('[data-new]', sheet)?.addEventListener('click', anew(() => one(w))); return;
    }
    if (!h) return show(w.word, question(w), can);
    if (!h.sure) return show(w.word, `${asked(w)}${doubt(h)}<p class="why">${basis(w)}</p>`, [['그 말이었어요', () => { itwas(w.id); end(); }], ['아니에요, 물어볼게요', () => { unsaid(w.id); end(); }]]);
    if (h.no && can[1]) return show(w.word, `<p class="note">[${can[0][0]}]를 누른 말입니다. ${advice(w)}</p>${question(w)}`, [again, can[1]]);
    if (h.told || h.late && some) {
      show(w.word, `${asked(w)}${blanks(w)}<p class="why">${h.told ? '[계약서 문장]에 골라 둔 문장입니다. 답이 바뀌었으면 고치세요.' : '들은 답을 적어 두면 [계약서 문장]에 들어갑니다.'}</p>${h.phrase ? `<p class="why">${quote(h)}</p>` : ''}`, [h.told && can.length > 1 ? can[0] : again, ['끝', leave]], h.told && can.length > 1 ? { skip: again } : {}); check(); return filling(check);
    }
    if (can.length < 2 && some) {   // 값을 물은 말이 상담에서 들렸다. 들린 문장에 숫자가 있으면 보고 옮겨 적는다
      show(w.word, `${asked(w)}<p class="why">${trace(h)}들은 값을 빈칸에 적으세요. 못 들었으면 되살리세요.</p>${blanks(w)}`, [again, ['그대로 두기', leave]]); check(); return filling(check);
    }
    show(w.word, `${asked(w)}<p class="why">${h.late ? '답을 들은 말로 적어 두었습니다. 못 들었으면 [답 지우기]를 누르세요.' : `${trace(h)}이 질문의 답을 들었나요? 못 들었으면 되살리세요.`}</p>${w.clause ? `<p class="why">${field.form.short} ${w.clause.art}. ${w.clause.text}</p>` : ''}`, can.length > 1 ? can : [again, ['그대로 두기', () => sheet.close()]], can.length > 1 ? { skip: again } : {});
  }
  function askall() {
    const all = asks(), must = today ? all : all.filter(w => few(w) && !heard.has(w.id)); let list = must.length ? must : all, i = 0, note = '';
    const next = text => { note = text; i++; stash(); step(); };
    /** 골라 둔 문장 가운데 아직 덜 찬 것. 업체가 앞에 있을 때 마저 묻는다. 누르면 채우는 창이 열리고 여기로 돌아온다 */
    const holes = () => { const list = drafted().filter(w => !today?.asks?.[w.id] && empty(w.write.text, fills.get(w.id))); return list.length ? `<p class="why holes">빈칸이 남은 문장: ${list.map(w => `<button class="t" data-hole="${w.id}">${w.word}</button>`).join(' ')}</p>` : ''; };
    const patch = () => $$('[data-hole]', sheet).forEach(b => b.onclick = () => blank(words.get(b.dataset.hole), step, { back: step }));
    const step = () => {
      const was = note && `<p class="note">${note}</p>`; note = '';
      if (i >= list.length) {
        const more = [...all.filter(w => !list.includes(w)), ...(today ? [] : list.filter(w => !heard.has(w.id)))], n = told().length, no = refused().length, open = holes(); if (list !== must || !more.length) { if (!open) return sheet.close(); show('다 물어봤습니다', `${was}<p class="ask">빈칸이 남은 문장이 있습니다.</p>${open.replace('빈칸이 남은 문장: ', '')}`, [['끝', () => sheet.close()]], { onend: settle }); return patch(); }
        show('먼저 물어볼 말은 여기까지', `${was}<p class="ask">이어서 물어볼 말이 ${gaji(more.length)} 남았습니다.</p><p class="why">${more.map(w => w.word).join(', ')}</p>${n || no ? `<p class="why">${n ? `약속받은 ${gaji(n)}는 [계약서 문장]에 골라 두었습니다. ` : ''}${no ? `불리한 답을 들은 ${gaji(no)}는 결과 화면에 따로 놓았습니다.` : ''}</p>` : ''}${open}`, [['여기까지', () => sheet.close()], ['이어서 묻기', () => { list = more; i = 0; step(); }]], { onend: settle }); return patch();
      }
      const w = list[i], h = heard.get(w.id), side = `${i + 1} / ${list.length}`;
      if (h) return show(w.word, `${was}${asked(w)}${doubt(h)}<p class="why">${basis(w)}</p>`, [['그 말이었어요', () => { itwas(w.id); next(''); }], ['아니에요, 물어볼게요', () => { unsaid(w.id); step(); }]], { side, onend: settle });
      const last = i + 1 >= list.length; show(w.word, was + question(w), reply(w, next, { side, last, back: step }), { side, onend: settle, skip: [last ? '끝' : '다음 질문', () => next(`‘${w.word}’, 안 나온 말로 남겨 두었습니다.`)] });
    };
    step();
  }
  const phone = /iPhone|iPad|Android/i.test(UA), texting = s => location.href = `sms:?&body=${encodeURIComponent(s)}`;
  function sms() {
    const all = asks(), must = today ? all : all.filter(w => few(w) && !heard.has(w.id)), some = (must.length ? must : all).slice(0, 5);   // 열 가지가 넘는 질문을 한 통에 담으면 보내기도 답하기도 어렵다
    // 받는 업체가 누구의 문자인지 알게 상담한 날을 적는다. 받은 글을 붙여 넣었거나 손으로 지운 상담은 언제 했는지 모른다. 만난 적 없이 견적서만 받았을 수도 있어 ‘문의드렸던 사람’이라고 적는다
    const when = !today && talked, who = signed() ? field.signed || '계약한 사람' : today ? today.who || '상담받은 사람' : when ? `${day(when)}에 상담받은 사람` : '문의드렸던 사람', asking = (list, from = 1) => list.map((w, i) => `${from + i}. ${wording(w)}`).join('\n');
    const text = `안녕하세요. ${who}입니다. ${today && !today.who ? '확인하고 싶은 것이 있어' : when ? '그때 여쭙지 못한 것이 있어' : '정하기 전에 여쭙고 싶은 것이 있어'} 문자 드립니다.\n\n${asking(some)}\n\n${field.bye || '편하실 때 답 부탁드립니다.'}`, tip = '이름을 적고, 필요 없는 줄은 지우고 보내세요.';
    show('문자로 묻기', `<textarea aria-label="보낼 글">${esc(text)}</textarea><p class="why">${tip}</p>${some.length < all.length ? `<p class="why more">${gaji(some.length)}만 넣었습니다. <button class="t" data-more>나머지 ${gaji(all.length - some.length)}도 넣기</button></p>` : ''}`, [['복사하기', b => copy($('textarea', sheet).value, b)],
      phone ? ['문자 앱 열기', () => texting($('textarea', sheet).value)] : ['다른 앱으로 보내기', b => navigator.share ? navigator.share({ text: $('textarea', sheet).value }).catch(() => {}) : copy($('textarea', sheet).value, b)]]);
    const box = $('textarea', sheet), grow = () => { box.style.height = 'auto'; box.style.height = box.scrollHeight + 2 + 'px'; }; grow(); box.addEventListener('input', grow);   // 보낼 글이 칸 안에서 잘리지 않게 글 높이에 맞춘다
    // 남은 질문만 끼워 넣는다. 그 사이 손으로 고친 인사말은 그대로 둔다
    $('[data-more]', sheet)?.addEventListener('click', () => { const more = asking(all.filter(w => !some.includes(w)), some.length + 1), rows = box.value.split('\n'), last = rows.findLastIndex(l => /^\d+\. /.test(l)); rows.splice(last < 0 ? rows.length : last + 1, 0, more); box.value = rows.join('\n'); $('.more', sheet).remove(); grow(); });
  }
  /** 계약서에 옮겨 적을 문장. 약속받은 말만 골라 두고 나머지는 눌러서 고른다. 묻지 않은 것이 약속처럼 적히지 않게 하고, 불리한 답을 들은 말은 아예 뺀다 */
  function write() {
    const mine = field.words.filter(here), chosen = new Set(drafted()), sure = told().filter(w => mine.includes(w)).sort(rarest), by = [...chosen].filter(w => !sure.includes(w)).sort(rarest), rest = asks().filter(w => !by.includes(w)), bare = mine.filter(w => !sure.includes(w) && !by.includes(w) && !rest.includes(w) && !heard.get(w.id)?.no), form = w => w.write.from === 'form' && !that(w);
    /** 고르지 않은 문장은 어디를 눌러도 골라지고, 고른 문장은 빈칸을 채울 수 있게 펼친다 */
    const row = (w, on) => { const id = `w-${w.id}`, from = `<small>${form(w) ? `${field.form.short} ${w.clause.art}` : `${w.write.from === 'plus' && !that(w) ? `${field.form.short} ${w.clause.art}에 몇 마디를 더해 ` : ''}이 사이트가 쓴 예문`}</small>`, h = heard.get(w.id);
      return `<input type="checkbox" id="${id}" value="${w.id}"${on ? ' checked' : ''}><div>${on ? `<label for="${id}"><b>${w.word}</b></label>${blanks(w)}${h?.phrase ? quote(h) : ''}${from}` : `<label for="${id}"><b>${w.word}</b>${esc(script(w)).replace(/\(\u00a0+\)[^\s)]*/g, m => `<span class="tie">${m}</span>`)}${from}</label>`}</div>`; };
    const rows = list => `<ul class="lines">${list.map(w => `<li>${row(w, chosen.has(w))}</li>`).join('')}</ul>`, part = (name, list) => list.length ? `<h3>${name} ${gaji(list.length)}</h3>${rows(list)}` : '', last = rest.filter(w => !heard.has(w.id));
    const picked = () => { const on = new Set($$('.lines [type=checkbox]:checked', sheet).map(i => i.value)); return [...sure, ...by, ...bare, ...rest].filter(w => on.has(w.id)); };
    const text = list => { const from = list.flatMap((w, i) => form(w) && !excess(w.write, fills.get(w.id)).length ? [i + 1] : []), name = `공정거래위원회 ${field.form.name}의 문구를 줄인 것`;
      return `${signed() ? '아래처럼 해 주실 수 있는지 답 부탁드립니다.' : '계약서에 이렇게 적어 주실 수 있을까요?'}\n\n${list.map((w, i) => `${i + 1}. ${script(w)}`).join('\n')}\n\n${from.length === list.length ? `${name}입니다.` : from.length ? `${from.join(', ')}번은 ${name}이고, 나머지는 함께 정할 예문입니다.` : signed() ? '' : '함께 정할 예문입니다.'}${list.some(hollow) ? ' 빈칸은 함께 채웁니다.' : ''}`.replace(/\n +/g, '\n').trim(); };
    const ready = () => { if (!$('.lines', sheet)) return;   // 복사하고 나서 다른 창을 열었으면 그 창의 단추는 건드리지 않는다
      const list = picked(), n = list.length, left = list.reduce((n, w) => n + hollow(w), 0), b = $('.acts .b', sheet), html = n ? `고른 ${n}문장 복사${left ? ` <small>빈칸 ${left}개 남음</small>` : ''}` : '적을 문장을 고르세요'; for (const x of $$('.acts .b', sheet)) x.disabled = !n; if (b.innerHTML !== html) b.innerHTML = html; };
    show('계약서 문장', `<h2>${sure.length ? signed() ? '약속받은 말을 문자로 남기세요' : '약속받은 말을 계약서에 적으세요' : `${josa(field.other, '이', '가')} 그러겠다고 한 것만 고르세요`}</h2><p class="why">${signed() ? `고른 문장을 ${field.other}에 문자로 보내세요. 그러겠다는 답을 받아 두면 됩니다.` : `고른 문장의 빈칸을 채워 ${field.other}에 문자로 보내거나, 계약서 특약 칸에 옮겨 적으세요.`}</p>${part('약속받은 말', sure)}${part('골라 둔 말', by)}${part('나온 말과 답을 들은 말', bare)}${part('비슷한 말만 나와 확인할 말', rest.filter(w => heard.has(w.id)))}${last.length ? `<details${last.length < rest.length || sure.length + by.length + bare.length ? '' : ' open'}><summary><h3>아직 안 나온 말 ${gaji(last.length)}</h3></summary>${rows(last)}</details>` : ''}<p class="why">‘${josa(field.form.short, '’이라고', '’라고')} 적은 것은 ${josa(field.form.name, '을', '를')} 짧게 줄인 문장이고, 나머지는 이 사이트가 쓴 예문입니다. 법률 상담을 대신하지 않습니다. <a href="${field.form.url}">${field.form.short} 원문</a></p>`, [['', b => { copy(text(picked()), b); setTimeout(ready, 1650); }], ...(phone ? [['문자 앱 열기', () => texting(text(picked()))]] : [])]);
    $('.body', sheet).addEventListener('change', ({ target: el }) => { if (el.type === 'checkbox') { const li = el.closest('li'), w = words.get(el.value); lines.set(w.id, el.checked); stash(); sheet.onend ||= settle; li.innerHTML = row(w, el.checked); $('[type=checkbox]', li).focus({ preventScroll: true }); ready(); } });
    filling(ready); ready();
  }
  /** 함께 결정할 사람에게 보낼 그림. 창을 먼저 띄워 두고 [보내기]를 누르면 보내기 창이 열린다(사파리는 누른 직후에만 열어 준다) */
  async function card() {
    const hue = getComputedStyle(page), order = [...field.words].sort(rarest);
    const blob = await draw({ paper: hue.getPropertyValue('--paper').trim(), ink: hue.getPropertyValue('--ink').trim(), title: [`${kind === 'sample' ? '예시 ' : ''}${field.scene}에서`, head.textContent],
      words: order.map(w => ({ word: w.word, size: size(w.now / total()), said: !!heard.get(w.id)?.sure, maybe: heard.get(w.id)?.sure === false, no: !!heard.get(w.id)?.no })), foot: [refused().length ? '굵은 글자가 안 나온 말입니다. 밑줄 그은 말은 불리한 답을 들었습니다.' : `굵은 글자가 상담에서 안 나온 말입니다. ${basket()} ${total()}편에 드문 말일수록 큽니다.`, `출처 GenRank.com ${field.name}, ${span(field.weeks)}`, location.host] });
    show('그림으로 보내기', `<img class="card" alt="안 나온 말을 굵게 적은 그림. ${head.textContent}" src="${URL.createObjectURL(blob)}"><p class="why">함께 결정할 사람에게 보내 보세요. 들린 말, 업체 이름, 적은 값은 들어 있지 않습니다.</p>`, [['보내기', async b => { if (inside && !navigator.canShare) b.textContent = '이 화면을 캡처해 보내세요'; else if (await send(blob, `안나온말-${field.name}.png`) === 'saved') { b.textContent = '그림을 내려받았습니다'; $('.why', sheet).textContent = '사진첩이나 내려받은 파일에서 보내세요.'; } }]], { onend: () => URL.revokeObjectURL($('.card', sheet)?.src) });
  }
  /** 적어 둘 상담 하나. visit에 id가 있으면 그 상담을 고쳐 적는다. 계약한 뒤에 다시 묻는 말(today.asks)의 답은 그날의 것이라, 상담에서 들은 답을 덮지 않는다 */
  const record = (visit, from = { heard, fills, lines, on: talked }) => {
    const later = id => from.heard === heard && !!today?.asks?.[id], ids = (k, f) => [...(visit[k] || []).filter(later), ...[...from.heard].filter(([id, h]) => !later(id) && f(h)).map(([id]) => id)], said = ids('said', h => h.sure), near = ids('near', h => !h.sure);
    const own = k => Object.fromEntries([...Object.entries(visit[k] || {}).filter(([id]) => later(id)), ...[...from[k]].filter(([id]) => !later(id))]);
    return { ...visit, on: from.on || visit.on || '', field: field.id, said, near, told: ids('told', h => h.told), no: ids('no', h => h.no), late: ids('late', h => h.late && !h.told && !h.no), left: field.words.map(w => w.id).filter(id => !said.includes(id) && !near.includes(id)), fills: own('fills'), lines: own('lines') };
  };
  /** 업체 이름을 적는 칸과 거기 적은 이름. 비워 두면 안 쓴 번호를 붙인다. 하나를 지운 뒤에도 같은 이름이 둘 생기지 않게 한다 */
  const called = `<input aria-label="이름" enterkeyhint="done" autocomplete="off" placeholder="${field.place || '예: 사거리 2층, 목요일에 간 곳'}" maxlength="40">`;
  const name = () => { const used = keep.visits(field.id).map(v => v.name); let n = 1; while (used.includes(`${field.other} ${n}`)) n++; return $('input', sheet).value.trim() || `${field.other} ${n}`; };
  function keepIt() {
    show(`${field.other} 적어 두기`, `<h2>어디였나요?</h2>${called}<p class="why">이 폰에만 적어 둡니다. 두 곳부터는 대답이 다른 말과 어디서도 안 나온 말을 골라 드립니다.${/AppleWebKit/.test(UA) && !/Chrome\//.test(UA) ? ' 이 브라우저는 이 사이트를 한 달쯤(iOS 17까지는 일주일쯤) 안 쓰면 적어 둔 것을 지웁니다. 오래 둘 결과는 [그림으로 보내기]\u2060로 남기세요.' : ''}</p>`, [['적어 두기', () => {
      const own = name(), d = today, made = wrote(keep.save(record({ name: own, ...linked(d || field.days?.find(x => last === tale(x))) }))); sheet.close(); if (!made) { state.textContent = '이 브라우저가 저장을 막아 적어 두지 못했습니다.'; return; }
      if (d?.id === 'first') { keep.setJust(`${field.id}/first`, { heard: [], of: '-' }); unroll(made); }   // 빈소를 정하기 전에 들은 답은 그 장례식장의 상담이 된다. 다음 곳에서는 이 화면을 처음부터 다시 쓴다
      else if (d) { whose = made; only(d); state.textContent = `‘${own}’에 적어 두었습니다.${left().length ? ' 여기서 듣는 답도 함께 적힙니다.' : ''}`; fit(); return; }
      else { saved = along(made, last); last = `‘${own}’에서 적어 둔 상담입니다.`; stash(); mine(); const b = $('[data-do=keep]', dock); if (b) { b.dataset.do = 'reset'; b.textContent = onward(); } }
      const list = keep.visits(field.id), { apart } = keep.compare(field.words, list);
      state.innerHTML = `‘${esc(own)}’ 상담을 적어 두었습니다. ${list.length > 1 ? `<button class="t" data-do="mine">${apart.length ? `대답이 다른 말 ${gaji(apart.length)}` : `${places(list.length)}을 견준 것`}</button>${apart.length ? '가' : '이'} 바로 아래에 있습니다.` : closed() ? '다음에 열면 첫 화면에 나옵니다.' : `다른 ${field.other}에 가면 [${onward()}]를 누르세요.`}`; fit();
    }]]);
    $('input', sheet).focus();
  }
  /** 적어 둔 상담 하나를 결과 화면으로 편다 */
  const unroll = v => { reset('kept'); saved = v; talked = v.on || ''; unfold(v); calm = true; finish(`‘${v.name}’에서 적어 둔 상담입니다.`); calm = false; scrollTo({ top: 0, behavior: 'instant' }); };
  /** 지운 상담이 이 탭에 남긴 것도 치운다: 방금 한 상담과, 그날 화면마다 들은 답 */
  const wipe = id => { if (keep.just(field.id)?.kept === id) keep.setJust(field.id, null); leave(id); };
  /** 그날 화면마다 남은, 고른 업체의 표시를 지운다. of: '-'는 비운 자리다. 뒤로 가기로 되살아난 쪽이, 답이 이미 그 업체의 기록에 적힌 것을 안다 */
  const leave = id => { for (const d of field.days || []) if (keep.just(`${field.id}/${d.id}`)?.of === id) keep.setJust(`${field.id}/${d.id}`, { heard: [], of: '-' }); };
  /** 적어 둔 상담끼리 견준다. 말이 나왔다는 것만으로는 무어라 답했는지 모르므로, 한 곳이라도 대답을 적은 말만 견준다. 못 들은 칸을 누르면 그 업체에 물을 질문이 열린다 */
  function mine() {
    const list = keep.visits(field.id); $('#mine')?.remove(); shelf(); if (!list.length) return;
    const { never, apart, same, owed } = keep.compare(field.words, list), many = list.length > 1, link = w => `<a href="/${field.id}/${w.id}/">${w.word}</a>`, ask = (w, v, name) => `<button class="t" data-ask="${w.id}" data-of="${v.id}">${name}</button>`, by = (a, b) => rarest(a.w, b.w);
    const table = rows => `<ul class="both">${rows.map(({ w, says }) => `<li><b>${link(w)}</b><dl>${list.map((v, i) => `<div><dt>${esc(v.name)}</dt><dd>${says[i] ? esc(says[i]) : ask(w, v, v.left.includes(w.id) ? '안 나온 말' : '답을 안 적은 말')}</dd></div>`).join('')}</dl></li>`).join('')}</ul>`;
    const drafts = v => field.words.filter(w => !v.no?.includes(w.id) && (v.lines?.[w.id] ?? (v.told?.includes(w.id) || !!v.fills?.[w.id]))).length, heardAt = v => field.words.map(w => ({ w, say: keep.stood(v, w) })).filter(x => x.say).sort(by);
    /** 계약한 뒤에 그날만의 질문을 묻고 들은 답(v.asked). 상담 때의 답과 섞지 않고 날 이름을 붙여 따로 적는다 */
    const later = v => (field.days || []).map(d => [d, (v.asked?.[d.id]?.heard || []).filter(([id, h]) => words.has(id) && (h.told || h.no))]).filter(([, list]) => list.length).map(([d, list]) => `<p class="src">${d.name}에 들은 답</p><dl class="answers">${list.map(([id, h]) => `<div><dt>${link(words.get(id))}</dt><dd>${h.no ? '안 된대요' : '약속받았어요'}</dd></div>`).join('')}</dl>`).join('');
    const part = (v, i) => { const said = many ? [] : heardAt(v), due = owed[i].sort(rarest), n = drafts(v); return `<li><span class="q own">${esc(v.name)}</span><p class="src">${day(v.date)}에 적음. ${v.left.length ? `안 나온 말 ${gaji(v.left.length)}` : '들어야 할 말이 다 나왔습니다'}${v.told?.length ? `, 약속받은 말 ${gaji(v.told.length)}` : ''}${v.no?.length ? `, 불리한 답 ${gaji(v.no.length)}` : ''}</p>
${said.length ? `<dl class="answers">${said.map(({ w, say }) => `<div><dt>${link(w)}</dt><dd>${esc(say)}</dd></div>`).join('')}</dl>` : ''}${later(v)}${due.length ? `<p class="owed"><span>다른 곳 답만 적혀 있는 말</span>${due.map(w => ask(w, v, w.word)).join(' ')}</p>` : ''}
<p class="row"><button class="t" data-open="${v.id}">모두 보기</button><button class="t" data-paper="${v.id}">계약서 문장${n ? ` ${n}개` : ''}</button><button class="t" data-forget="${v.id}">지우기</button></p></li>`; };
    const s = document.createElement('section'); s.id = 'mine';
    s.innerHTML = `${apart.length ? `<h2>대답이 다른 말 ${gaji(apart.length)}</h2>${table(apart.sort(by))}` : ''}${same.length ? `<p class="alike">${list.length === 2 ? '두 곳' : '모두'} 대답이 같은 말: ${same.sort(rarest).map(w => `${link(w)}(${esc(keep.stood(list[0], w))})`).join(', ')}</p>` : ''}
${many ? `<h2>${places(list.length)} 모두에서 안 나온 말${never.length ? ` ${gaji(never.length)}` : '은 없습니다'}</h2>${never.length ? `<ol class="words mine">${never.map(w => `<li class="w s3">${link(w)}</li>`).join(' ')}</ol>` : ''}` : `<h2>적어 둔 ${field.other}</h2>`}
<ul class="asks">${list.map(part).join('')}</ul>`;
    s.addEventListener('click', e => {
      const b = e.target.closest('button'), { forget, open, paper, ask, of } = b?.dataset || {}; if (forget && !e.twice) {   // 되돌릴 수 없으므로 한 번 더 눌러야 지운다
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '한 번 더 누르면 지웁니다'; setTimeout(() => { delete b.dataset.sure; b.textContent = '지우기'; }, 4000); return; }
        const here = [saved?.id, whose?.id].includes(forget); wrote(keep.remove(forget)); wipe(forget);
        mine(); if (mode === 'idle' || here) reset(); else if (today) reopen(); return;   // 펴 놓은 상담을 지웠으면 첫 화면으로 간다
      }
      const id = open || paper || of, v = id && keep.visits(field.id).find(v => v.id === id); if (!v) return;   // 폰의 기록을 다시 읽는다
      unroll(v); if (paper) write(); else if (ask) one(words.get(ask));
    });
    $('main').prepend(s);
  }
  /** 다른 탭에서 같은 상담을 고치거나 지웠으면 이 탭에 펴 둔 것도 맞춘다. 달력 링크는 늘 새 탭으로 열리므로 첫 화면이 뒤에 남는다. 그대로 두면 다음에 적을 때 옛 답으로 덮는다 */
  function sync() {
    if (keep.raw(field.id) === seen) return; wrote(); const own = saved || whose, v = own && keep.visits(field.id).find(v => v.id === own.id); redate();
    if (sheet.open && (own || today)) { sheet.onend = null; sheet.close(); }
    taking = true;
    try {
      if (own && !v) { wipe(own.id); reset(); }
      else if (today) whose || !filled(pack()) ? reopen() : only(today);   // 어느 업체인지 모른 채 누른 답이 있으면, 다른 탭에서 방금 적은 업체의 기록에 붙이지 않는다
      else if (v) {
        const old = new Map(heard); [...heard.keys()].forEach(unsaid); fills.clear(); lines.clear(); saved = v; unfold(v);
        heard.forEach((h, id) => Object.assign(h, { ...old.get(id), sure: h.sure, told: h.told, no: h.no, late: !!v.late?.includes(id) || (old.get(id)?.late ?? !!(h.told || h.no)) }));   // 들린 문장은 이 탭에만 있으므로 그대로 둔다
        calm = true; settle(); calm = false;
      }
    } finally { taking = false; }
    mine(); if (mode !== 'idle' || opening) return;
    if (sheet.open) sheet.addEventListener('close', () => { if (mode === 'idle' && !sheet.open) reset(); }, { once: true }); else reset();
  }
  /** 고른 날짜를 달력 칸에 되살린다 */
  function redate() { if (!box) return; const chosen = keep.dates(field.id); for (const i of $$('input[type=date]', box)) i.value = chosen[i.name] || ''; dates(); }

  const acts = { listen: anew(() => { sheet.close(); listen(); }), sample, result, after, call: anew(call), hand: anew(() => { sheet.close(); hand(); }), halt: () => { mode = 'halt'; state.textContent = '마지막 말까지 알아듣는 중입니다.'; }, paste, sms, askall, write, card, keep: () => { if (today?.asks && unsaved()?.how === tale(today)) carry(); keepIt(); }, stop: () => stop(), finish: () => { audio?.pause(); finish(mode !== 'hand' ? '예시를 여기까지 들었습니다.' : heard.size ? `손으로 ${gaji(heard.size)}를 지웠습니다.` : '마이크 없이 묻고 적은 상담입니다.'); }, reset: () => { audio?.pause(); if (!carry()) reset(); },
    etc, all, just, whom, also: cross, fresh: ask, calendar, when,
    shelf: () => { const next = coming()[0]; if (!next || next.id === 'visit' && next.date !== now()) return when(); scrollTo({ top: 0, behavior: 'instant' }); if (next.id !== 'visit') return only(next); anew(() => { reset('hand'); calm = true; finish('마이크 없이 묻고 적은 상담입니다.'); calm = false; askall(); })(); }, mine: () => { const go = $('[data-do=mine]', dock)?.dataset.go, all = $$('#mine [data-open]'); if (go) location.href = go; else if (all.length === 1) all[0].click(); else $('#mine')?.scrollIntoView(); } };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (e.twice && (b?.closest('.dock') || performance.now() - shut < 800)) return e.preventDefault();   // 둘째 두드림은 그 자리에 새로 생긴 단추를 누르게 된다
    if (b && acts[b.dataset.do]) { if (/^(listen|sample|result|call|paste|hand|halt|stop|finish|reset|just)$/.test(b.dataset.do)) scrollTo({ top: 0, behavior: 'instant' }); acts[b.dataset.do](); if (demo && mode === 'idle' && sheet.open) still(); return; }   // 화면이 바뀌는 단추는 맨 위에서 시작한다. 내려가 있으면 결과 머리글이 안 보인다
    const li = e.target.closest('.stage .w'); if (!li || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); const w = words.get(li.dataset.id);
    if (mode === 'hand') return heard.has(w.id) ? unsaid(w.id) : said(w.id, null, '');
    one(w); if (demo && mode === 'idle') still();   // 창 뒤에서 예시가 계속 지나가지 않게 끝난 모습으로 놓는다
  });

  // 높이만 바뀌면 줄었을 때와, 맨 위에서 늘었을 때만 다시 맞춘다. 내려가 읽는 중에 위가 늘면 글이 밀린다. 창이 떠 있거나 120px 넘게 줄면 자판이 올라온 것이라 그대로 둔다
  addEventListener('resize', () => { const [h] = room(); if (page.clientWidth !== width || matchMedia('(min-width: 900px)').matches || !sheet.open && (h < tall - 1 && h > tall - 120 || h > tall + 1 && scrollY < 1)) fit(); });
  items.forEach((li, id) => li.style.viewTransitionName = 'w-' + id);
  for (const el of [pick.ask, pick.ai]) el.addEventListener('change', () => { if (mode === 'idle') { run++; demo = false; [...heard.keys()].forEach(unsaid); talk.replaceChildren(); hush(false); } change(() => { weigh(); if (mode === 'idle' && !resume()) read(); }); });
  addEventListener('pageshow', () => { if ([pick.ask, pick.ai].some(el => el.dataset.at !== el.value)) { weigh(); if (mode === 'idle') read(); } });   // 뒤로 돌아오면 브라우저가 고르는 칸의 값만 되살리고 셈은 그대로 둔다
  if (box) for (const i of $$('input[type=date]', box)) i.addEventListener('change', () => dates(true)); redate();
  for (const on of ['storage', 'pageshow', 'visibilitychange']) addEventListener(on, () => { if (!document.hidden || on === 'storage') sync(); });

  // 뒤로 가기로 되살아난 쪽: 그 사이 다른 쪽에서 이어 적었으면 탭에 남은 것으로 다시 편다. 그대로 두면 다음에 누를 때 옛 답으로 덮는다
  addEventListener('pageshow', e => {
    if (!e.persisted || saved || whose || busy() || kind === 'sample') return; if (mode === 'idle') return sheet.open || !(unsaved() || heldDay()) === !!$('[data-do=just]', dock)?.hidden || reset();
    const d = today, v = keep.just(d ? `${field.id}/${d.id}` : field.id), own = !d && v?.kept && keep.visits(field.id).find(x => x.id === v.kept);
    const away = !v && (d ? filled(pack()) && keep.just(field.id) : field.days?.some(x => last === tale(x) && keep.just(`${field.id}/${x.id}`))); if (!v ? !away : !v.kept && !v.of && mark(v) === mark(pack())) return;   // away: 이 쪽의 답이 다른 쪽에서 그날과 결과 사이로 옮겨 갔거나 업체의 기록에 적혔다
    if (sheet.open) { sheet.onend = null; sheet.close(); }
    calm = true; if (d) { today = null; only(d); } else own ? unroll(own) : !v || v.kept ? reset() : just(); calm = false;   // 쪽을 넘기는 움직임이 남아 있을 때 새 움직임을 시작하면 크롬이 화면을 바꾸지 않는다
  });

  // ── 열기 ─────────────────────────────────
  // ?q=질문, ?ai=AI   그 질문이나 그 AI의 답으로 글자 크기를 정해 연다        ?day=start   그날 물어볼 말만 띄운다
  // 고른 날짜가 오늘이면 링크로 열지 않아도 그날 물어볼 말부터 보여 준다. 적어 두지 않은 상담이 있으면 첫 화면을 연다. 다른 업체와 묻는 중일 수 있고, 그날 화면에 적은 답은 앞 업체의 기록에 붙는다
  const due = field.days?.find(d => d.id === query.get('day')) || coming().find(d => d.date === now() && (d.id === 'visit' || !unsaved())), meet = due?.id === 'visit', stale = meet && (keep.dates(field.id).visit || now()) !== now();   // stale: 상담받는 날의 링크를 다른 날에 열었다. 상담받는 날에는 물어볼 말만 추리지 않고 [마이크 켜기]가 있는 첫 화면을 그대로 둔다
  if (field.asks.includes(query.get('q'))) pick.ask.value = query.get('q');
  if (count(field, pick.ask.value, query.get('ai') || '').answers >= LEAST && [...pick.ai.options].some(o => o.value === query.get('ai'))) pick.ai.value = query.get('ai');
  let again; try { mine(); again = (!due || meet) && resume(); } catch (e) { console.error(e); }   // 글꼴을 기다리지 않는다. 늦게 바꾸면 처음 온 사람의 제목이 한 번 지나간다. 적어 둔 기록을 읽지 못해도 첫 화면은 뜬다
  const hurry = setTimeout(() => { weigh(); stage.classList.add('up'); }, 1000);   // 글꼴이 더 늦으면 폰에 있는 글꼴로 맞춰 먼저 보인다
  Promise.all(['880 1em Hahmlet', '400 1em Plex', '600 1em Plex'].map(x => document.fonts?.load(x))).catch(() => {}).then(() => {
    clearTimeout(hurry); fonts = true; ask(); weigh(); stage.classList.add('up');   // 크기를 맞추는 일이 켤 때 가장 무겁다. 출처 줄에 글이 다 들어온 뒤 한 번만 한다
    if (mode !== 'idle' || sheet.open || opening) return;   // 글꼴이 오기 전에 이미 눌렀으면 그 일을 끊지 않는다
    if (meet && !stale) state.textContent = '상담받는 날입니다. 마이크를 켜고 폰을 탁자에 두세요.';
    else if (due && !meet) { const real = id => keep.visits(field.id).some(v => v.id === id) && id; only(due, !real(query.get('day') === due.id && carried(location.hash)?.of) && real(keep.just(`${field.id}/${due.id}`)?.of) || ''); if (mode === 'idle' && !resume()) still(); }   // 새로 고쳐도 고른 업체를 그대로 편다. 앞 상담부터 묻는 창이 뜨면 그 뒤에는 첫 화면을 둔다
    else if (again) return;   // 적어 둔 결과 위에 예시를 덧씌우지 않는다. 움직임을 줄여 둔 폰에서도 이 줄이 먼저다
    else if (matchMedia('(prefers-reduced-motion: reduce)').matches || keep.last() || unsaved()) still();
    else preview();
  });
}
