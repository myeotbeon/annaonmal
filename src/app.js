// 화면. 들어야 할 말을 굵은 글자로 놓고, 나온 말은 홀쭉하게 만든다.
import { finder } from '/ear/find.js';
import { asks as listenFor } from '/ear/again.js';
import { Listener, engine, microphone, supported, light, dark } from '/listen.js';
import { gaji, clock, esc, josa, day, size, span, askUrl, around } from '/ko.js';
import { count } from '/count.js';
import { fresh } from '/fresh.js';
import { plan, move, ics, google } from '/days.js';
import { draw, send } from '/card.js';
import * as keep from '/keep.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const field = JSON.parse($('#field')?.textContent || 'null');
// 카카오톡이나 인스타그램 안쪽 창은 마이크, 내려받기, 보내기를 막기도 한다. 막힌 자리에서 사파리나 크롬으로 나가는 길을 알린다
const UA = navigator.userAgent, kakao = /KAKAOTALK/i.test(UA), inside = kakao || /NAVER\(inapp|Instagram|FBAN|FBAV|; ?wv\)/i.test(UA), OUT = '앱 안에서 연 창이라 막혔을 수 있습니다. 창 메뉴에서 다른 브라우저로 열어 주세요.';

document.addEventListener('click', e => { const b = e.target.closest('[data-do=copy]'); if (b) copy(b.dataset.text, b); });
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});
// 쪽을 넘기는 움직임이 중간에 끊겨도 오류로 남기지 않는다
for (const name of ['pageswap', 'pagereveal']) addEventListener(name, e => { for (const p of [e.viewTransition?.ready, e.viewTransition?.finished]) p?.catch(() => {}); });

async function copy(text, button) {
  const was = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = '복사했습니다'; } catch { button.textContent = '복사가 막혀 있습니다'; }
  setTimeout(() => button.textContent = was, 1600);
}

// ── 뜨는 화면 하나를 돌려 쓴다 ─────────────────
const sheet = document.createElement('dialog'); sheet.className = 'sheet'; document.body.append(sheet);
// 아이폰은 두 번 두드려도 click의 detail이 늘 1이다. 같은 자리를 0.4초 안에 다시 누른 것도 둘째 두드림으로 본다(느린 폰을 생각해 첫 두드림의 처리가 끝난 때부터 잰다)
let tapped = [-1e3, 0, 0]; addEventListener('click', e => { const [t, x, y] = tapped, now = tapped = [e.timeStamp, e.clientX, e.clientY]; setTimeout(() => now[0] = performance.now()); e.twice = e.detail > 1 || e.detail === 1 && e.timeStamp - t < 400 && Math.hypot(e.clientX - x, e.clientY - y) < 30; }, true);
let opened = 0, shut = 0;   // 두 번 두드렸을 때 둘째 두드림이 막 열린 창이나 막 바뀐 질문의 단추, 창이 닫힌 자리의 말을 누르지 않게 한다
sheet.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !(e.twice && performance.now() - opened < 800)) sheet.acts[b.dataset.act]?.(b); });
sheet.addEventListener('close', () => { shut = performance.now(); if (typed) { back(); eye.addEventListener('resize', back, { once: true }); setTimeout(() => eye.removeEventListener('resize', back), 1200); } sheet.onend?.(); });
// 자판이 올라오면 창을 남은 화면에 맞춘다. 그대로 두면 맨 아래 단추가 자판 뒤로 숨는다. 아이폰은 글 칸을 보이려고 뒤의 쪽까지 밀어 올리므로, 자판을 썼으면 창을 닫을 때 있던 자리로 돌린다
const eye = window.visualViewport; let typed = false, was = 0;
const back = () => scrollTo({ top: was, behavior: 'instant' });
const above = () => { const up = sheet.open && eye.scale < 1.01 && document.documentElement.clientHeight - eye.height > 120; typed ||= up; sheet.classList.toggle('up', up); sheet.style.cssText = up ? `height:${eye.height}px;inset:${eye.offsetTop}px 0 auto;margin:0` : ''; };
for (const on of ['resize', 'scroll']) eye?.addEventListener(on, above);
sheet.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[enterkeyhint]') && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); $('.acts .b.on', sheet)?.click(); } });   // 자판의 [완료]. 한글을 조합하는 중의 엔터는 넘긴다
function show(title, body, buttons = [], { side = '', onend, skip } = {}) {
  const at = sheet.open && document.activeElement?.closest('.acts') ? document.activeElement.dataset.act : '';
  sheet.setAttribute('aria-label', title); sheet.onend = null; sheet.acts = { close: () => sheet.close() };
  buttons.forEach(([, act], i) => sheet.acts['b' + i] = act); if (skip) sheet.acts.skip = skip[1];
  sheet.innerHTML = `<header><b>${title}</b><span>${side}</span><button class="t" data-act="close">닫기</button></header><div class="body">${body}</div>
<div class="acts">${buttons.map(([label], i) => `<button class="b${i === buttons.length - 1 ? ' on' : ''}" data-act="b${i}">${label}</button>`).join('')}${skip ? `<button class="t" data-act="skip">${skip[0]}</button>` : ''}</div>`;
  if (!sheet.open) { typed = false; was = scrollY; sheet.showModal(); } opened = performance.now(); sheet.onend = onend; $('.body', sheet).scrollTop = 0; if (at) ($(`.acts [data-act=${at}]`, sheet) || $('.acts .b.on', sheet))?.focus();   // 창을 갈아 끼워도 누르던 단추에 초점을 둔다
}

const stage = $('#stage');
if (stage && field) desk();

function desk() {
  const words = new Map(field.words.map(w => [w.id, w]));
  const items = new Map($$('.w', stage).map(li => [li.dataset.id, li])), heard = new Map();
  const head = $('h1', stage), state = $('.state', stage), talk = $('.talk', stage), dock = $('.dock', stage), title = head.innerHTML, idleDock = dock.innerHTML, hint = state.textContent, [begin, back] = hint.split(/\. (?=.)/);   // 켜는 때, 다시 켤 까닭
  const busy = () => ['listen', 'closing', 'feed', 'halt'].includes(mode);
  /** 듣는 중에 새로 고치거나 떠나려 하면 브라우저가 한 번 묻는다. 듣지 않을 때는 걸어 두지 않는다 */
  const stay = e => e.preventDefault(), guard = on => on ? addEventListener('beforeunload', stay) : removeEventListener('beforeunload', stay);
  // 아이폰 사파리에는 beforeunload가 없다. 떠나거나 다른 앱으로 갈 때 여태 들은 것을 적어 두면 [방금 한 상담 다시 보기]로 이어 볼 수 있다
  for (const on of ['pagehide', 'visibilitychange']) addEventListener(on, () => { if ((busy() || mode === 'hand') && heard.size && (on === 'pagehide' || document.hidden)) keep.setJust(field.id, { how: mode === 'hand' ? '손으로 지우다가 화면을 떠났습니다.' : '듣는 중에 화면을 떠나 여기까지 들었습니다.', kind, on: talked, heard: [...heard] }); });
  let mode = 'idle', last = '', run = 0, today = null, talked = '';   // run: 예시를 새로 틀거나 그만둘 때마다 하나씩 올라간다. today: 그날 물어볼 말만 띄웠을 때 그날
  let kind = 'idle', saved = null, whole = false;   // kind: 끝난 상담이 어디서 왔나(listen, feed, paste, hand, sample, kept). saved: 적어 둔 상담. whole: 나온 말까지 보이는 중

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
  /** 들린 말을 그 말이 든 문장, 바로 다음 말과 함께 적는다. 손님이 묻고 업체가 대답하므로, 다음 말까지 보여야 답을 들었는지 가릴 수 있다. 업체가 한 말인 줄 알면 다음 말은 적지 않는다 */
  /** 그 말이 든 문장 뒤로 같은 토막에 이어진 글. 묻고 답한 말이 한 토막에 함께 적히기도 한다 */
  const rest = (text, phrase) => { const rows = text.trim().replace(/([.?!])\s+/g, '$1\n').split('\n'), i = rows.findIndex(l => l.includes(phrase)); return i < 0 ? '' : rows.slice(i + 1).join(' ').trim(); };
  let past = [], waiting = [];   // past: 방금 들은 토막 셋, 가까운 것부터
  function hear(hits, text, at, who = '') {
    waiting.forEach(h => h.next = { who, row: around(`${h.more} ${text}`) }); waiting = []; past = [{ text, who }, ...past].slice(0, 3);
    for (const { id, phrase, sure } of hits) {
      const n = Math.max(past.findIndex(t => t.text.includes(phrase)), 0), from = past[n], after = past[n - 1]; if (!said(id, at, phrase, sure, around(from.text, phrase))) continue;
      const h = heard.get(id); h.who = from.who; h.more = from.who ? '' : rest(from.text, phrase);
      if (after) h.next = { who: after.who, row: around(`${h.more} ${after.text}`) }; else if (!who || who === '손님') { if (h.more) h.next = { who, row: around(h.more) }; waiting.push(h); }
    }
  }
  function unsaid(id) { heard.delete(id); items.get(id).classList.remove('said', 'maybe', 'no'); $('a', items.get(id)).removeAttribute('aria-label'); }
  /** 업체의 대답을 적는다. told는 약속받은 말, no는 불리한 답을 들은 말. 둘 다 나온 말로 치되, 약속은 [계약서 문장]에 골라 두고 불리한 답은 결과 화면에 남긴다 */
  function answer(id, how) { said(id, null, ''); const h = heard.get(id); h.told = how === 'told'; h.no = how === 'no'; items.get(id).classList.toggle('no', h.no); $('a', items.get(id)).setAttribute('aria-label', `${words.get(id).word}, ${h.no ? BAD : '약속받은 말'}`); }
  const BAD = '불리한 답을 들은 말', told = () => field.words.filter(w => heard.get(w.id)?.told), refused = () => field.words.filter(w => heard.get(w.id)?.no);
  const left = () => field.words.filter(w => !heard.get(w.id)?.sure && (!today || today.words.includes(w.id))), vague = () => field.words.filter(w => heard.get(w.id)?.sure === false), gone = () => field.words.length - left().length;
  /** 상담에서 나온 말의 수. 끝난 뒤에 따로 묻고 들은 답(late)은 빼고 센다. 되살리면 준다 */
  const came = () => field.words.filter(w => { const h = heard.get(w.id); return h?.sure && !h.late; }).length;

  function line(text, hits = [], at = 0, who = '') {
    let html = esc(text);
    for (const h of hits) html = html.replace(esc(h.phrase), m => `<mark>${m}</mark>`);
    const li = document.createElement('li'); li.innerHTML = `<time>${clock(at)}</time>` + (who ? `<b>${who}:</b> ` : '') + html; talk.append(li);
    while (talk.scrollHeight > talk.parentNode.clientHeight * .62 && talk.children.length > 1) talk.firstChild.remove();
    if (mode === 'idle' && !talk.offsetHeight) state.innerHTML = `<i class="tag">예시</i>${li.innerHTML}`;   // 휴대폰 첫 화면에는 받아 적은 글을 둘 자리가 없어 제목 아래 한 줄로 보여 준다. 내 상담을 듣는 줄 알지 않게 늘 예시라고 붙인다
  }

  function reset(next = 'idle') {
    if (mode === 'listen') ear.stop();
    hush(['listen', 'sample', 'feed'].includes(next)); guard(['listen', 'feed'].includes(next)); run++; mode = kind = next; talked = ['listen', 'sample'].includes(next) ? now() : ''; today = saved = null; whole = false; stage.classList.remove('whole'); stage.dataset.state = next; [...heard.keys()].forEach(unsaid); past = []; waiting = []; talk.replaceChildren(); state.textContent = next === 'idle' ? hint : '';
    items.forEach(li => li.hidden = false); lay([['', [...field.words].sort(rarest)]]); head.innerHTML = title; if (next === 'idle') { dock.innerHTML = idleDock; shelf(); } fit();
  }

  const change = f => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return f();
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
  /** 물어볼 차례: 안 나온 말을 AI 답에 드문 것부터, 비슷하게만 들린 말은 맨 뒤에 */
  const asks = () => { const rest = left().sort(rarest); return [...rest.filter(w => !heard.has(w.id)), ...rest.filter(w => heard.has(w.id))]; };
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
  /** 끝난 상담을 이 탭에 남기고, 적어 둔 상담이면 그 기록도 고친다. 하나씩 묻는 도중에 새로 고쳐도 적은 답이 사라지지 않는다 */
  const stash = () => { if (['listen', 'feed', 'paste', 'hand'].includes(kind)) keep.setJust(field.id, { how: last, kind, on: talked, heard: [...heard] }); if (saved) saved = keep.save(record(saved)) || saved; };
  function finish(how) {
    const n = left().length, v = vague().length, deaf = !heard.size && ['listen', 'feed'].includes(kind); mode = 'done'; run++; whole = false; stage.classList.remove('whole'); last = how; hush(false); guard(false);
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
<div class="more"><button class="t" data-do="keep"${saved ? ' disabled' : ''}>${saved ? '적어 두었습니다' : `<b>이 ${field.other} 적어 두기</b>`}</button>${paper()}<button class="t" data-do="etc">더 보기</button></div>`
        : `<button class="b" data-do="keep"${saved ? ' disabled' : ''}>${saved ? '적어 두었습니다' : `이 ${field.other} 적어 두기`}</button><button class="b on" data-do="write">계약서 문장</button><div class="more"><button class="t" data-do="etc">더 보기</button></div>`;
      fit();
    });
  }

  const paper = () => { const n = told().length; return `<button class="t" data-do="write">${n ? `<b>계약서 문장 ${n}개</b>` : '계약서 문장'}</button>`; };
  /** 답을 들었거나 판정을 고친 뒤에 화면을 다시 정리한다 */
  const settle = () => mode === 'done' ? finish(last) : today ? only(today) : 0;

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
    from.href = q ? askUrl(q) : from.dataset.all; from.textContent = q ? 'GenRank.com의 이 질문' : from.dataset.name; $('.weeks', stage).textContent = span(field.weeks);
    if (mode === 'done') finish(last); else fit();
  }
  /** 화면 읽는 법: 굵기는 상담이, 크기는 AI의 답이 정한다. 질문이나 AI를 골랐으면 그래서 무엇이 커졌는지 적는다 */
  function read() {
    const none = field.words.filter(w => !w.now).length, who = pick.ai.value ? label(pick.ai) : 'AI', tap = '누르면 질문이 나옵니다.';
    state.innerHTML = `<span class="read">${pick.ask.value || pick.ai.value ? `${pick.ask.value ? '이 질문에 ' : ''}${josa(who, '이', '가')} ${none ? `한 번도 안 한 말 ${gaji(none)}가 가장 큽니다` : '모든 말을 한 번은 했습니다'}. ${tap}` : `굵으면 ${josa(field.other, '이', '가')} 안 한 말, 크면 AI도 거의 안 해 준 말입니다. ${tap}<span class="wide"> ${back} ${begin}.</span>`}</span>`;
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
    const me = ++run; hush(true); state.textContent = `${begin}. 곧 예시 상담이 소리 없이 지나갑니다.`; await wait(2200);
    for (const l of field.sample.lines) {
      if (me !== run) return;
      line(l.text, l.hits, l.at, speaker(l)); await wait(420);
      if (me !== run) return;
      hear(l.hits, l.text, l.to, speaker(l)); await wait(l.hits.length ? 1050 : 480);
    }
    if (me === run) shown();
  }
  /** 예시가 지나갔다 */
  function shown() { hush(false); read(); }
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
    const t = clock((performance.now() - began) / 1000); mode = 'closing'; run++; state.textContent = '마지막 말까지 알아듣는 중입니다.'; stage.style.setProperty('--v', 0);
    await ear.stop(); finish(why || (heard.size ? `상담 ${t} 동안 ${gone() ? gaji(gone()) + '가' : '한 가지도 안'} 나왔습니다.` : `${t} 동안 들었습니다.`));
  }

  // ── 상담이 끝난 뒤에 열었다면 ─────────────────────
  // 첫 화면에서는 [마이크 켜기]만 눈에 띄게 두고, 다른 길은 여기 모은다
  function after() {
    show('상담이 끝난 뒤', `<h2>${josa(field.doc, '이나', '나')} 통화 녹음, 기억으로 찾아 드립니다</h2><ul class="ways"><li><button class="b on" data-act="paste">받은 ${field.doc} 붙여 넣기</button><p>${josa(field.doc, '이나', '나')} 문자에 있는 말을 지우고, 없는 말만 남깁니다.</p></li>
<li><button class="b" data-act="call">통화 녹음 넣기</button><p>전화로 상담했다면 녹음 파일을 이 폰 안에서 듣습니다.</p></li><li><button class="b" data-act="hand">들은 말 손으로 지우기</button><p>기억나는 말을 눌러 지우면 못 들은 말이 남습니다.</p></li></ul>`);
    Object.assign(sheet.acts, { paste, call, hand: () => { sheet.close(); hand(); } });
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
  function paste() {
    show('받은 글', `<h2>${josa(field.doc, '이나', '나')} 문자를 그대로 붙여 넣으세요</h2><textarea aria-label="받은 글" placeholder="${esc((field.letter || '').split('\n').slice(0, 3).join(' '))}…"></textarea><p class="why">글은 이 폰 안에서만 견줍니다. 어디로도 보내지 않습니다.${field.letter ? ' <button class="t" data-fill>예문 넣어 보기</button>' : ''}</p>`,
      [['안 나온 말 찾기', async () => {
        const text = $('textarea', sheet).value.trim(); if (text.length < 10) { $('.why', sheet).firstChild.data = '글을 먼저 붙여 넣으세요. 열 글자부터 찾습니다. '; return $('textarea', sheet).focus(); }
        const hits = finder(field.words, await sense(), true)(text);
        was = 0; sheet.close(); reset('paste'); for (const b of $$('button', dock)) b.disabled = true;   // 결과가 뜰 때까지 첫 화면 단추를 재운다
        hits.forEach(h => said(h.id, null, h.phrase, h.sure, around(text, h.phrase)));
        setTimeout(() => finish(gone() ? `받은 글에 ${gaji(gone())}가 있었습니다.` : `받은 글에서 찾은 말이 없습니다. ${field.doc}의 글자가 그림이면 복사되지 않습니다.`), 900);
      }]]);
    $('[data-fill]', sheet)?.addEventListener('click', () => { $('textarea', sheet).value = field.letter; });
    $('textarea', sheet).focus();
  }

  // ── 다시 여는 날 ───────────────────────────
  /** 그날 물어볼 말만 띄운다. 달력에 넣은 링크(?day=start)로 열었을 때도 여기로 온다 */
  function only(d) {
    if (today !== d) { reset('day'); today = d; }
    const rest = left(), no = refused(); lay([['', rest.sort(rarest)], [BAD, no, '', 'near']]); items.forEach((li, id) => li.hidden = ![...rest, ...no].some(w => w.id === id));
    head.textContent = rest.length ? `${d.name}에 물어볼 말 ${gaji(rest.length)}` : `${d.name}에 물어볼 말을 다 물었습니다.`; state.textContent = d.why;
    dock.innerHTML = rest.length ? `<button class="b" data-do="sms">문자로 묻기</button><button class="b on" data-do="askall">하나씩 묻기</button><div class="more">${paper()}<button class="t" data-do="reset">들어야 할 말 모두 보기</button></div>` : no.length < d.words.length ? `<button class="b" data-do="reset">처음으로</button><button class="b on" data-do="write">계약서 문장</button>` : `<button class="b on" data-do="reset">처음으로</button>`;   // 모두 불리한 답이면 계약서에 적을 문장이 없다
    fit();
  }
  const box = $('#again'), now = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const week = date => '일월화수목금토'[new Date(date + 'T00:00:00Z').getUTCDay()], coming = () => box ? plan(field.days, keep.dates(field.id)).filter(d => d.date >= now()).sort((a, b) => a.date < b.date ? -1 : 1) : [];
  const picked = (from = box) => Object.fromEntries($$('input[type=date]', from).filter(i => i.value).map(i => [i.name, i.value]));
  /** 이 상담에서 나왔거나 약속받은 말. 달력의 물어볼 말에서 빼고 따로 적는다. 예시 상담은 내 상담이 아니므로 치지 않는다 */
  const known = () => new Set(mode === 'done' && kind !== 'sample' ? [...heard].filter(([, h]) => h.sure && !h.no).map(([id]) => id) : []);
  const ahead = from => plan(field.days, picked(from)).filter(d => d.date > now() || d.date === now() && new Date().getHours() < 9);   // 알릴 아침 9시가 이미 지난 날은 달력에 넣지 않는다
  function dates(save) {
    const chosen = picked(), list = ahead(), none = Object.keys(chosen).length ? '알려 줄 아침 9시가 모두 지났습니다.' : '날짜를 하나 이상 고르세요.'; if (save) keep.setDates(field.id, chosen);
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
  /** 적어 둔 상담이나 다음에 물어볼 날이 있으면 첫 화면에서 바로 간다 */
  function shelf() {
    const b = $('[data-do=shelf]', dock), n = keep.visits(field.id).length, next = coming()[0]; if (!b) return;
    $('[data-do=just]', dock).hidden = !keep.just(field.id);
    b.hidden = !n && !next; b.textContent = [n && `적어 둔 상담 ${n}곳`, next && `다음에 물어볼 날 ${day(next.date)}`].filter(Boolean).join(', ');
  }

  /** 쪽을 벗어났거나 새로 고쳤어도 방금 끝난 상담을 그대로 다시 연다 */
  function just() { const v = keep.just(field.id); if (!v) return; reset(v.kind); talked = v.on || ''; v.heard.forEach(([id, h]) => { if (!words.has(id)) return; said(id, h.at, h.phrase, h.sure, h.row); if (h.told || h.no) answer(id, h.no ? 'no' : 'told'); Object.assign(heard.get(id), { late: h.late, who: h.who, next: h.next }); }); finish(v.how); }
  /** 날짜를 고르는 창. 칸은 아래 절의 것을 그대로 옮겨 온다 */
  function when() {
    const rows = $$('.when label', box).map(l => { const i = $('input', l); return `<li><label>${esc(l.firstChild.data.trim())} <input type="date" name="${i.name}" value="${i.value}"></label></li>`; });
    show('달력에 넣기', `<h2>날짜를 고르면 물어볼 날 아침 9시에 알려 줍니다</h2><ul class="ways dates">${rows.join('')}</ul><p class="why">고른 날짜는 이 폰 안에서만 씁니다. 달력 앱에서 여는 파일 하나를 내려받습니다.</p>`, [['달력에 넣기', () => {
      for (const i of $$('input', sheet)) $(`input[name=${i.name}]`, box).value = i.value; const none = dates(true);
      if ($('[data-do=calendar]', box).disabled) return $('.why', sheet).textContent = none;
      calendar(); sheet.close(); const other = '<a href="#again">날짜마다 있는 [구글 달력에 넣기]</a>'; state.innerHTML = inside ? `앱 안에서 연 창에는 파일이 안 내려올 수 있습니다. ${other}를 누르거나, 창 메뉴에서 다른 브라우저로 여세요.` : `내려받은 파일을 열면 달력 앱에 물어볼 날이 들어갑니다. 안 열리면 ${other}를 누르세요.`;
    }]]);
    const why = $('.why', sheet), first = why.textContent; $('.dates', sheet).addEventListener('change', () => { const n = ahead(sheet).length; why.textContent = n ? `알림 ${n}번을 넣습니다. ${first}` : first; });
  }
  function etc() {
    show('더 보기', `<ul class="ways">${box ? `<li><button class="b on" data-act="when">물어볼 날 달력에 넣기</button><p>${field.days.filter(d => d.of).slice(0, 2).map(d => d.name).join(', ')}처럼 물어볼 말이 따로 있는 날 아침 9시에 알려 줍니다.</p></li>` : ''}
<li><button class="b" data-act="card">그림으로 보내기</button><p>함께 결정할 사람에게 결과를 보냅니다.</p></li>
<li><button class="b" data-act="all">${whole ? '안 나온 말만 보기' : '나온 말 확인하기'}</button><p>${whole ? '나온 말을 다시 뺍니다.' : '말만 나오고 답은 못 들었으면 되살립니다.'}</p></li>
<li><button class="b" data-act="reset">처음으로</button><p>첫 화면으로 갑니다.${saved ? ' 적어 둔 상담은 그 아래에 있습니다.' : kind === 'sample' ? '' : ' 창을 닫거나 다음 상담을 마칠 때까지는 [방금 한 상담 다시 보기]로 다시 엽니다.'}</p></li></ul>`);
    Object.assign(sheet.acts, { when, card, all: () => { sheet.close(); all(); }, reset: () => { sheet.close(); reset(); } });
  }

  /** 나온 말로 지운 것까지 한 화면에 놓는다. 손님이 묻기만 했거나 나중에 알려 준다고 한 말도 나온 말로 지워지므로 여기서 되살린다 */
  function all() { if (whole) return finish(last); whole = true; change(() => { sort(true); items.forEach((li, id) => { li.hidden = false; if (heard.get(id)?.sure) li.style.width = ''; }); stage.classList.add('whole'); }); setTimeout(() => $$('.cut', stage).at(-1)?.scrollIntoView({ block: 'center' }), 400); }

  // ── 안 나온 말로 하는 일 ────────────────────────
  const basis = w => `${w.clause ? `${field.form.short} ${w.clause.art}. ${w.clause.text} ${w.clause.art === '전문' ? '' : (w.clause.law || w.clause.then || field.form.binds) + ' '}` : w.why ? w.why + ' ' : ''}${basket()} ${total()}편 가운데 ${w.now ? `${w.now}편에${w.now / total() > .12 ? '' : '만'} 이런 말이 나옵니다` : '이런 말이 나온 답은 한 편도 없습니다'}(출처 ${busy() ? 'GenRank.com' : `<a href="${$('.from', stage).href}">GenRank.com</a>`}, ${span(field.weeks)}).${busy() ? '' : ` <a href="/${field.id}/${w.id}/">근거 읽기</a>`}`;   // 듣는 중에는 떠나는 길을 두지 않는다
  /** 물을 문장. 계약한 뒤의 날에는 그날에 맞는 문장이 따로 있다(content의 days.asks) */
  const wording = w => today?.asks?.[w.id] || w.ask, asked = w => `<p class="ask">“${wording(w)}”</p>`, question = w => `${asked(w)}<p class="why">${basis(w)}</p>`;
  /** 그 말이 든 문장과 바로 다음 말. 어떤 말이 걸렸는지 밑줄로 보인다 */
  const quote = h => { const say = (html, who) => `${who ? `<b>${who}</b> ` : ''}“${html}”`; return `<span class="heard">${say(esc(h.row || h.phrase).replace(esc(h.phrase), m => `<mark>${m}</mark>`), h.who)}${h.next ? `<br>${say(esc(h.next.row), h.next.who)}` : ''}</span>`; };
  const trace = h => h.phrase ? `${h.at != null ? `${clock(h.at)}에 이렇게 들려서` : '받은 글에 이렇게 적혀 있어'} 지웠습니다. ${quote(h)}` : '나온 말로 지워 두었습니다. ';
  const doubt = h => `<p class="why">${h.phrase ? `${h.at != null ? `${clock(h.at)}에 이렇게 들렸습니다.` : '받은 글에 이렇게 적혀 있습니다.'} ${quote(h)}` : '비슷한 말만 나왔습니다. '}이 말이었나요?</p>`;
  const itwas = id => { const h = heard.get(id); said(id, h.at, h.phrase, true, h.row); Object.assign(heard.get(id), { who: h.who, next: h.next }); };
  /** 업체의 대답은 셋 가운데 하나다: 그러겠다고 했거나, 불리한 답이거나, 아직 답이 없거나. 단추 이름은 질문에 맞춘다(content의 reply). 값이나 사람을 물은 말은 들은 답을 적으면 되므로 단추가 하나고, 약속으로 치지 않는다 */
  const reply = (w, done) => { const [no, yes] = w.reply || ['안 된대요', '약속받았어요'];
    return no ? [[no, () => { answer(w.id, 'no'); done(`‘${w.word}’, ${no.replace(/대요$/, '다고').replace(/래요$/, '라고')} 적었습니다.`); }], [yes, () => { answer(w.id, 'told'); done(`‘${w.word}’ 문장을 계약서에 넣을 것으로 골라 두었습니다.`); }]]
      : [[yes, () => { said(w.id, null, ''); done(`‘${w.word}’, 답을 들은 말로 옮겼습니다. 계약서에 넣으려면 [계약서 문장]에서 고르세요.`); }]]; };
  /** 계약한 뒤에는 다른 업체와 견줄 수 없다 */
  const signed = () => today && !/^(first|sign)$/.test(today.id);
  /** 불리한 답을 들은 말에서 할 일. 조항이 업체 말을 뒤집지 못하는 말은 조항을 내밀라고 하지 않는다(content의 refused) */
  const advice = w => { const first = w.refused ?? (w.clause ? '아래 조항을 보여 주며 한 번 더 물으세요.' : ''); return [first, signed() ? `${first && '그래도 안 되면 '}1372 소비자상담센터에 물어보세요.` : `다른 ${field.other}에도 물어 답을 견주세요.`].filter(Boolean).join(' '); };
  const end = () => { sheet.close(); settle(); };
  function one(w) {
    const h = heard.get(w.id), can = reply(w, end), again = ['되살리기', () => { unsaid(w.id); end(); }];
    if (mode === 'idle' || mode === 'sample') return show(w.word, `${asked(w)}<p class="why">${h ? `예시 상담 ${clock(h.at)}에 ${h.sure ? '나온' : '비슷하게 들린'} 말입니다. ` : ''}${basis(w)}</p>`, [['닫기', () => sheet.close()]]);
    if (!h) return show(w.word, question(w), can);
    if (!h.sure) return show(w.word, `${asked(w)}${doubt(h)}<p class="why">${basis(w)}</p>`, [['그 말이었어요', () => { itwas(w.id); end(); }], ['아니에요, 물어볼게요', () => { unsaid(w.id); end(); }]]);
    if (h.no) return show(w.word, `<p class="note">[${can[0][0]}]를 누른 말입니다. ${advice(w)}</p>${question(w)}`, [again, can[1]]);
    if (h.told) return show(w.word, `${asked(w)}<p class="why">[${can.at(-1)[0]}]를 눌러 [계약서 문장]에 골라 두었습니다. 답이 바뀌었으면 고치세요.</p>${h.phrase ? `<p class="why">${quote(h)}</p>` : ''}`, [again, can[0]]);
    show(w.word, `${asked(w)}<p class="why">${trace(h)}이 질문의 답을 들었나요? 못 들었으면 되살리세요.</p>${w.clause ? `<p class="why">${field.form.short} ${w.clause.art}. ${w.clause.text}</p>` : ''}`, can.length > 1 ? can : [again, ['그대로 두기', () => sheet.close()]], can.length > 1 ? { skip: again } : {});
  }
  function askall() {
    const all = asks(), must = today ? all : all.filter(w => few(w) && !heard.has(w.id)); let list = must.length ? must : all, i = 0, note = '';
    const next = text => { note = text; i++; if (mode === 'done') stash(); step(); };
    const step = () => {
      const was = note && `<p class="note">${note}</p>`; note = '';
      if (i >= list.length) {
        const more = [...all.filter(w => !list.includes(w)), ...(today ? [] : list.filter(w => !heard.has(w.id)))], n = told().length, no = refused().length; if (list !== must || !more.length) return sheet.close();
        return show('먼저 물어볼 말은 여기까지', `${was}<p class="ask">이어서 물어볼 말이 ${gaji(more.length)} 남았습니다.</p><p class="why">${more.map(w => w.word).join(', ')}</p>${n || no ? `<p class="why">${n ? `약속받은 ${gaji(n)}는 [계약서 문장]에 골라 두었습니다. ` : ''}${no ? `불리한 답을 들은 ${gaji(no)}는 결과 화면에 따로 놓았습니다.` : ''}</p>` : ''}`, [['여기까지', () => sheet.close()], ['이어서 묻기', () => { list = more; i = 0; step(); }]], { onend: settle });
      }
      const w = list[i], h = heard.get(w.id), side = `${i + 1} / ${list.length}`;
      if (h) return show(w.word, `${was}${asked(w)}${doubt(h)}<p class="why">${basis(w)}</p>`, [['그 말이었어요', () => { itwas(w.id); next(''); }], ['아니에요, 물어볼게요', () => { unsaid(w.id); step(); }]], { side, onend: settle });
      show(w.word, was + question(w), reply(w, next), { side, onend: settle, skip: [i + 1 < list.length ? '다음 질문' : '끝', () => next(`‘${w.word}’, 안 나온 말로 남겨 두었습니다.`)] });
    };
    step();
  }
  function sms() {
    const all = asks(), must = today ? all : all.filter(w => few(w) && !heard.has(w.id)), some = (must.length ? must : all).slice(0, 5);   // 열 가지가 넘는 질문을 한 통에 담으면 보내기도 답하기도 어렵다
    // 받는 업체가 누구의 문자인지 알게 상담한 날을 적는다. 받은 글을 붙여 넣었거나 손으로 지운 상담은 언제 했는지 몰라 적지 않는다
    const when = talked, who = signed() ? field.signed || '계약한 사람' : `${!today && when ? `${day(when)}에 ` : ''}상담받은 사람`, asking = (list, from = 1) => list.map((w, i) => `${from + i}. ${wording(w)}`).join('\n');
    const text = `안녕하세요. ${who}입니다. ${today ? '확인하고 싶은 것이 있어' : '그때 여쭙지 못한 것이 있어'} 문자 드립니다.\n\n${asking(some)}\n\n${field.bye || '편하실 때 답 부탁드립니다.'}`, tip = '이름을 적고, 필요 없는 줄은 지우고 보내세요.';
    const phone = /iPhone|iPad|Android/i.test(navigator.userAgent);
    show('문자로 묻기', `<textarea aria-label="보낼 글">${esc(text)}</textarea><p class="why">${tip}</p>${some.length < all.length ? `<p class="why more">${gaji(some.length)}만 넣었습니다. <button class="t" data-more>나머지 ${gaji(all.length - some.length)}도 넣기</button></p>` : ''}`, [['복사하기', b => copy($('textarea', sheet).value, b)],
      phone ? ['문자 앱 열기', () => location.href = `sms:?&body=${encodeURIComponent($('textarea', sheet).value)}`] : ['다른 앱으로 보내기', b => navigator.share ? navigator.share({ text: $('textarea', sheet).value }).catch(() => {}) : copy($('textarea', sheet).value, b)]]);
    const box = $('textarea', sheet), grow = () => { box.style.height = 'auto'; box.style.height = box.scrollHeight + 2 + 'px'; }; grow(); box.addEventListener('input', grow);   // 보낼 글이 칸 안에서 잘리지 않게 글 높이에 맞춘다
    // 남은 질문만 끼워 넣는다. 그 사이 손으로 고친 인사말은 그대로 둔다
    $('[data-more]', sheet)?.addEventListener('click', () => { const more = asking(all.filter(w => !some.includes(w)), some.length + 1), rows = box.value.split('\n'), last = rows.findLastIndex(l => /^\d+\. /.test(l)); rows.splice(last < 0 ? rows.length : last + 1, 0, more); box.value = rows.join('\n'); $('.more', sheet).remove(); grow(); });
  }
  /** 계약서에 옮겨 적을 문장. 약속받은 말만 골라 두고 나머지는 눌러서 고른다. 묻지 않은 것이 약속처럼 적히지 않게 하고, 불리한 답을 들은 말은 아예 뺀다 */
  function write() {
    const mine = field.words.filter(w => !today || today.words.includes(w.id)), sure = told().filter(w => mine.includes(w)).sort(rarest), rest = asks(), loose = mine.filter(w => !sure.includes(w) && !rest.includes(w) && !heard.get(w.id).no), form = w => w.write.from === 'form';
    const part = (name, list) => list.length ? `<h3>${name} ${gaji(list.length)}</h3><ul class="lines">${list.map(w => `<li><label><input type="checkbox" value="${w.id}"${sure.includes(w) ? ' checked' : ''}><span><b>${w.word}</b>${w.write.text}<small>${form(w) ? `${field.form.short} ${w.clause.art}` : `${w.write.from === 'plus' ? `${field.form.short} ${w.clause.art}에 몇 마디를 더해 ` : ''}이 사이트가 쓴 예문`}</small></span></label></li>`).join('')}</ul>` : '';
    const picked = () => { const on = new Set($$('input:checked', sheet).map(i => i.value)); return [...sure, ...loose, ...rest].filter(w => on.has(w.id)); };
    const text = list => { const from = list.flatMap((w, i) => form(w) ? [i + 1] : []), name = `공정거래위원회 ${field.form.name}의 문구를 줄인 것`;
      return `${signed() ? '아래처럼 해 주실 수 있는지 답 부탁드립니다.' : '계약서에 이렇게 적어 주실 수 있을까요?'}\n\n${list.map((w, i) => `${i + 1}. ${w.write.text}`).join('\n')}\n\n${from.length === list.length ? `${name}입니다.` : from.length ? `${from.join(', ')}번은 ${name}이고, 나머지는 함께 정할 예문입니다.` : '함께 정할 예문입니다.'}${list.some(w => /\([^)]*[\s\u00a0]{2}|\([^)]* \/ /.test(w.write.text)) ? ' 빈칸은 함께 채웁니다.' : ''}`; };
    const ready = () => { if (!$('.lines', sheet)) return;   // 복사하고 나서 다른 창을 열었으면 그 창의 단추는 건드리지 않는다
      const n = $$('input:checked', sheet).length, b = $('.acts .b', sheet); b.disabled = !n; b.textContent = n ? `고른 ${n}문장 복사` : '적을 문장을 고르세요'; };
    show('계약서 문장', `<h2>${sure.length ? '약속받은 말을 계약서에 적으세요' : `${josa(field.other, '이', '가')} 그러겠다고 한 것만 고르세요`}</h2><p class="why">고른 문장만 복사합니다. ${field.other}에 문자로 보내거나 계약서 특약 칸에 옮겨 적고, 빈칸은 함께 채우세요.</p>${part('약속받은 말', sure)}${part('말은 나왔지만 약속받지 않은 말', loose)}${part('비슷한 말만 나와 확인할 말', rest.filter(w => heard.has(w.id)))}${part('아직 안 나온 말', rest.filter(w => !heard.has(w.id)))}<p class="why">‘${josa(field.form.short, '’이라고', '’라고')} 적은 것은 ${josa(field.form.name, '을', '를')} 짧게 줄인 문장이고, 나머지는 이 사이트가 쓴 예문입니다. 법률 상담을 대신하지 않습니다. <a href="${field.form.url}">${field.form.short} 원문</a></p>`, [['', b => { copy(text(picked()), b); setTimeout(ready, 1650); }]]);
    $('.body', sheet).onchange = ready; ready();
  }
  /** 함께 결정할 사람에게 보낼 그림. 창을 먼저 띄워 두고 [보내기]를 누르면 보내기 창이 열린다(사파리는 누른 직후에만 열어 준다) */
  async function card() {
    const hue = getComputedStyle(page), order = [...field.words].sort(rarest);
    const blob = await draw({ paper: hue.getPropertyValue('--paper').trim(), ink: hue.getPropertyValue('--ink').trim(), title: [`${kind === 'sample' ? '예시 ' : ''}${field.scene}에서`, head.textContent],
      words: order.map(w => ({ word: w.word, size: size(w.now / total()), said: !!heard.get(w.id)?.sure, maybe: heard.get(w.id)?.sure === false, no: !!heard.get(w.id)?.no })), foot: [refused().length ? '굵은 글자가 안 나온 말입니다. 밑줄 그은 말은 불리한 답을 들었습니다.' : `굵은 글자가 상담에서 안 나온 말입니다. ${basket()} ${total()}편에 드문 말일수록 큽니다.`, `출처 GenRank.com ${field.name}, ${span(field.weeks)}`, location.host] });
    show('그림으로 보내기', `<img class="card" alt="안 나온 말을 굵게 적은 그림. ${head.textContent}" src="${URL.createObjectURL(blob)}"><p class="why">함께 결정할 사람에게 보내 보세요. 들린 말이나 업체 이름은 들어 있지 않습니다.</p>`, [['보내기', async b => { if (inside && !navigator.canShare) b.textContent = '이 화면을 캡처해 보내세요'; else if (await send(blob, `안나온말-${field.name}.png`) === 'saved') { b.textContent = '그림을 내려받았습니다'; $('.why', sheet).textContent = '사진첩이나 내려받은 파일에서 보내세요.'; } }]], { onend: () => URL.revokeObjectURL($('.card', sheet)?.src) });
  }
  /** 적어 둘 상담 하나. visit에 id가 있으면 그 상담을 고쳐 적는다 */
  const record = visit => ({ ...visit, on: talked, field: field.id, said: [...heard].filter(([, h]) => h.sure).map(([id]) => id), told: told().map(w => w.id), no: refused().map(w => w.id), near: vague().map(w => w.id), left: left().filter(w => !heard.has(w.id)).map(w => w.id) });
  function keepIt() {
    show(`${field.other} 적어 두기`, `<h2>어디였나요?</h2><input aria-label="이름" enterkeyhint="done" autocomplete="off" placeholder="${field.place || '예: 사거리 2층, 목요일에 간 곳'}" maxlength="40"><p class="why">이 폰에만 적어 둡니다. 두 곳 이상 적으면 어디서도 안 나온 말을 골라 드립니다.${/AppleWebKit/.test(UA) && !/Chrome\//.test(UA) ? ' 이 브라우저는 이 사이트를 한 달쯤(iOS 17까지는 일주일쯤) 안 쓰면 적어 둔 것을 지웁니다. 오래 둘 결과는 [그림으로 보내기]로 남기세요.' : ''}</p>`, [['적어 두기', () => {
      const name = $('input', sheet).value.trim() || `${field.other} ${keep.visits(field.id).length + 1}`;
      saved = keep.save(record({ name })); sheet.close(); mine();
      state.textContent = saved ? `‘${name}’ 상담을 적어 두었습니다. 첫 화면 아래에서 다시 볼 수 있습니다.` : '이 브라우저가 저장을 막아 적어 두지 못했습니다.';
      const b = $('[data-do=keep]', dock); if (saved && b) { b.textContent = '적어 두었습니다'; b.disabled = true; }
    }]]);
    $('input', sheet).focus();
  }
  function mine() {
    const list = keep.visits(field.id); $('#mine')?.remove(); shelf(); if (!list.length) return;
    const never = field.words.filter(w => list.every(v => v.left.includes(w.id))), names = ids => ids.map(id => words.get(id)?.word).filter(Boolean).join(', ');
    const s = document.createElement('section'); s.id = 'mine';
    s.innerHTML = `<h2>${list.length > 1 ? `${list.length}곳 모두에서 안 나온 말${never.length ? ` ${gaji(never.length)}` : '은 없습니다'}` : `적어 둔 ${field.other}`}</h2>${list.length > 1 && never.length ? `<ol class="words mine">${never.map(w => `<li class="w s3"><a href="/${field.id}/${w.id}/">${w.word}</a></li>`).join(' ')}</ol>` : ''}
<ul class="asks">${list.map(v => `<li><span class="q own">${esc(v.name)}</span><p>${v.left.length ? `안 나온 말 ${gaji(v.left.length)}: ${names(v.left.slice(0, 7))}${v.left.length > 7 ? ' …' : ''}` : '들어야 할 말이 다 나왔습니다'}</p>${v.told?.length ? `<p>약속받은 말: ${names(v.told)}</p>` : ''}${v.no?.length ? `<p>${BAD}: ${names(v.no)}</p>` : ''}<p class="src">${v.date} <button class="t" data-open="${v.id}">모두 보기</button> <button class="t" data-forget="${v.id}">지우기</button></p></li>`).join('')}</ul>`;
    s.addEventListener('click', e => {
      const { forget, open } = e.target.dataset || {}; if (forget && !e.twice) {   // 되돌릴 수 없으므로 한 번 더 눌러야 지운다
        const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '한 번 더 누르면 지웁니다'; setTimeout(() => { delete b.dataset.sure; b.textContent = '지우기'; }, 4000); return; }
        keep.remove(forget); mine(); if (saved?.id === forget) saved = null;
      }
      const v = open && list.find(v => v.id === open); if (!v) return;
      reset('kept'); saved = v; talked = v.on || ''; for (const [ids, sure] of [[v.said, true], [v.near || [], false]]) ids.forEach(id => words.has(id) && said(id, null, '', sure)); for (const how of ['told', 'no']) (v[how] || []).forEach(id => words.has(id) && answer(id, how)); finish(`‘${v.name}’에서 적어 둔 상담입니다.`); scrollTo({ top: 0 });
    });
    $('main').prepend(s);
  }

  const acts = { listen, sample, result, after, call, hand, halt: () => { mode = 'halt'; state.textContent = '마지막 말까지 알아듣는 중입니다.'; }, paste, sms, askall, write, card, keep: keepIt, stop: () => stop(), finish: () => { audio?.pause(); finish(mode !== 'hand' ? '예시를 여기까지 들었습니다.' : heard.size ? `손으로 ${gaji(heard.size)}를 지웠습니다.` : '지운 말이 없습니다.'); }, reset: () => { audio?.pause(); reset(); },
    etc, all, just, fresh: ask, calendar, shelf: () => ($('#mine') || box).scrollIntoView() };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (e.twice && (b?.closest('.dock') || performance.now() - shut < 800)) return e.preventDefault();   // 둘째 두드림은 그 자리에 새로 생긴 단추를 누르게 된다
    if (b && acts[b.dataset.do]) { if (/^(listen|sample|result|call|paste|hand|halt|stop|finish|reset)$/.test(b.dataset.do)) scrollTo({ top: 0, behavior: 'instant' }); return acts[b.dataset.do](); }   // 화면이 바뀌는 단추는 맨 위에서 시작한다. 내려가 있으면 결과 머리글이 안 보인다
    const li = e.target.closest('.stage .w'); if (!li || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); const w = words.get(li.dataset.id);
    if (mode === 'hand') return heard.has(w.id) ? unsaid(w.id) : said(w.id, null, '');
    one(w);
  });

  // 높이만 바뀌면 줄었을 때와, 맨 위에서 늘었을 때만 다시 맞춘다. 내려가 읽는 중에 위가 늘면 글이 밀린다. 창이 떠 있거나 120px 넘게 줄면 자판이 올라온 것이라 그대로 둔다
  addEventListener('resize', () => { const [h] = room(); if (page.clientWidth !== width || matchMedia('(min-width: 900px)').matches || !sheet.open && (h < tall - 1 && h > tall - 120 || h > tall + 1 && scrollY < 1)) fit(); });
  items.forEach((li, id) => li.style.viewTransitionName = 'w-' + id);
  for (const el of [pick.ask, pick.ai]) el.addEventListener('change', () => { if (mode === 'idle') { run++; [...heard.keys()].forEach(unsaid); talk.replaceChildren(); hush(false); } change(() => { weigh(); if (mode === 'idle') read(); }); });
  addEventListener('pageshow', () => { if ([pick.ask, pick.ai].some(el => el.dataset.at !== el.value)) { weigh(); if (mode === 'idle') read(); } });   // 뒤로 돌아오면 브라우저가 고르는 칸의 값만 되살리고 셈은 그대로 둔다
  if (box) { const chosen = keep.dates(field.id); for (const i of $$('input[type=date]', box)) { i.value = chosen[i.name] || ''; i.addEventListener('change', () => dates(true)); } dates(); }

  // ── 열기 ─────────────────────────────────
  // ?q=질문, ?ai=AI   그 질문이나 그 AI의 답으로 글자 크기를 정해 연다        ?day=start   그날 물어볼 말만 띄운다
  // 고른 날짜가 오늘이면 링크로 열지 않아도 그날 물어볼 말부터 보여 준다
  const query = new URLSearchParams(location.search), due = field.days?.find(d => d.id === query.get('day')) || coming().find(d => d.date === now());
  if (field.asks.includes(query.get('q'))) pick.ask.value = query.get('q');
  if (count(field, pick.ask.value, query.get('ai') || '').answers >= LEAST && [...pick.ai.options].some(o => o.value === query.get('ai'))) pick.ai.value = query.get('ai');
  mine(); const hurry = setTimeout(() => { weigh(); stage.classList.add('up'); }, 1000);   // 글꼴이 더 늦으면 폰에 있는 글꼴로 맞춰 먼저 보인다
  Promise.all(['880 1em Hahmlet', '400 1em Plex', '600 1em Plex'].map(x => document.fonts?.load(x))).catch(() => {}).then(() => {
    clearTimeout(hurry); fonts = true; ask(); weigh(); stage.classList.add('up');   // 크기를 맞추는 일이 켤 때 가장 무겁다. 출처 줄에 글이 다 들어온 뒤 한 번만 한다
    if (mode !== 'idle' || sheet.open || opening) return;   // 글꼴이 오기 전에 이미 눌렀으면 그 일을 끊지 않는다
    if (due) only(due);
    else if (matchMedia('(prefers-reduced-motion: reduce)').matches) { field.sample?.lines.forEach(l => l.hits.forEach(h => said(h.id, l.to, h.phrase, h.sure))); if (field.sample) shown(); }
    else preview();
  });
}
