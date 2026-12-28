// 휴대폰 화면을 재서 docs/phone.md에 적는다(playwright-core와 크롬이 있는 컴퓨터에서, 먼저 node scripts/serve.mjs를 켜 두고).
//   PLAYWRIGHT=<playwright-core가 있는 package.json> CHROME=<크롬 실행 파일> node scripts/phone.mjs [주소]
// 업종마다 폰 크기 여섯으로 첫 화면과 상담이 끝난 화면을 열어 넘침, 단추 자리, 글자 크기, 누를 자리, 대비를 잰다. 표에는 업종 가운데 가장 나쁜 값을 적는다.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { FIELDS } from './lib/fields.mjs';
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core');
const base = process.argv[2] || 'http://localhost:4173', ROOT = path.resolve(import.meta.dirname, '..');
const SIZES = [[320, 568, '아이폰 SE 1세대'], [360, 640, '작은 안드로이드'], [375, 547, '아이폰 SE, 사파리의 띠가 다 보일 때'], [390, 664, '아이폰, 주소창이 있을 때'], [412, 780, '갤럭시 S'], [430, 739, '아이폰 플러스, 사파리의 띠가 다 보일 때']];
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true });

/** 쪽 안에서 잰다: 보이는 것만 */
const measure = () => {
  const $$ = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth && !e.closest('[hidden]')), box = e => e.getBoundingClientRect(), page = document.documentElement;
  const stage = document.querySelector('#stage'), main = document.querySelector('.dock .b.on'), px = e => parseFloat(getComputedStyle(e).fontSize);
  const rgb = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const light = c => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const said = document.createElement('i'); said.className = 'w said'; stage.append(said);
  const paper = getComputedStyle(stage).backgroundColor, thin = getComputedStyle(said).color; said.remove();
  return {
    over: page.scrollWidth - page.clientWidth, tall: stage.offsetHeight - page.clientHeight,
    button: { from: box(main).top / innerHeight, end: innerHeight - box(main).bottom, height: box(main).height },
    controls: Math.min(...$$('.dock button, .bar nav a, .pick select').map(e => box(e).height)),
    // 누를 자리를 넓힌 칸이 옆의 출처 링크를 덮지 않는지: 링크 한가운데를 짚으면 그 링크가 잡혀야 한다
    link: $$('.key .from').every(a => { a.scrollIntoView({ block: 'nearest' }); const r = [...a.getClientRects()].sort((p, q) => q.width - p.width)[0], hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); scrollTo(0, 0); return a.contains(hit); }),
    words: $$('.stage .w').map(px),
    // 말의 누를 자리: 글자 한가운데에서 위아래로 짚어 가며, 그 말이 잡히는 높이
    tap: Math.min(...$$('.stage .w').map(e => { e.scrollIntoView({ block: 'center' }); const r = box(e), on = y => e.contains(document.elementFromPoint(r.left + r.width / 2, y)); let a = r.top + r.height / 2, b = a; while (a > 0 && on(a - .5)) a -= .5; while (b < innerHeight && on(b + .5)) b += .5; scrollTo(0, 0); return Math.floor(b - a); })),
    read: Math.min(...$$('.lead h1, .lead p, .key p, .dock button').map(px)),
    ink: ratio(paper, getComputedStyle(stage).color), thin: ratio(paper, thin)
  };
};
const open = async (w, h, url) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await ctx.newPage();
  // 예시 소리를 40배로 넘기는 가짜 재생기. 끝난 화면까지 기다리는 시간만 줄이고 화면 코드는 그대로다
  await p.addInitScript(() => { window.Audio = function () { let from = 0, on = false; return { play() { from = performance.now(); on = true; return Promise.resolve(); }, pause() { on = false; }, get currentTime() { return on ? (performance.now() - from) / 25 : 0; }, get ended() { return this.currentTime > 70; } }; }; });
  // 새 주를 물은 답은 배포본에서 새로 잰 주가 없을 때 오는 것으로 채운다. 안내 한 문장까지 붙은 화면을 잰다
  await ctx.route('**/api/week/**', r => r.fulfill({ json: { added: [], checked: new Date().toISOString() } }));
  await p.goto(base + url); await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.waitForTimeout(500); return p;
};
/** 예시 상담을 끝까지 튼 화면 */
const toEnd = async p => { await p.click('[data-do=sample]'); await p.waitForFunction(() => document.querySelector('#stage').dataset.state === 'done'); await p.waitForTimeout(500); return p; };
const width = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const rows = await Promise.all(SIZES.map(async ([w, h, name]) => {
  const all = await Promise.all(FIELDS.map(async f => { const p = await open(w, h, `/${f}/`), m = await p.evaluate(measure); await toEnd(p); m.done = await p.evaluate(measure); await p.context().close(); return m; }));
  const most = pick => Math.max(...all.map(pick)), least = pick => Math.min(...all.map(pick));
  return {
    w, h, name, over: most(m => m.over), tall: most(m => m.tall), done: most(m => m.done.tall), doneWide: most(m => m.done.over), doneEnd: least(m => m.done.button.end), doneSmall: least(m => Math.min(...m.done.words)), from: least(m => m.button.from), end: least(m => m.button.end), height: least(m => m.button.height),
    controls: least(m => m.controls), tap: least(m => m.tap), link: all.every(m => m.link && m.done.link), small: least(m => Math.min(...m.words)), big: most(m => Math.max(...m.words)), read: least(m => m.read), ink: least(m => m.ink), thin: least(m => m.thin)
  };
}));

// 첫 화면 뒤의 화면들: 가장 좁은 폰에서 옆으로 넘치지 않는지
const steps = await Promise.all([
  ['상담이 끝난 화면', '/gym/', async p => { await p.click('.dock [data-do=after]'); await p.click('[data-act=paste]'); await p.click('[data-fill]'); await p.click('.sheet .b.on'); await p.waitForTimeout(1500); }],
  ['하나씩 묻기', '/gym/', async p => { await p.click('.stage .w'); await p.waitForTimeout(400); }],
  ['되묻고 채우는 빈칸', '/interior/', async p => { await p.click('.stage .w'); await p.waitForTimeout(900); await p.click('.sheet .acts button:last-child'); await p.waitForSelector('.sheet .gap'); await p.waitForTimeout(900); }],
  ['계약서 문장', '/pilates/', async p => { await toEnd(p); await p.click('.dock [data-do=write]'); await p.waitForTimeout(400); for (const box of await p.$$('.sheet .lines [type=checkbox]:visible')) await box.click(); }],
  ['적어 둔 두 곳', '/moving/', async p => { const ids = await p.$$eval('.stage .w', all => all.map(e => e.dataset.id)); await p.evaluate(ids => localStorage.setItem('annaonmal.visits', JSON.stringify(['가', '나'].map((name, i) => ({ id: name, field: 'moving', name, date: '2026-12-01', said: ids.slice(0, 6), left: ids.slice(6), told: ids.slice(0, 6 - i), no: ids.slice(6 - i, 6) })))), ids); await p.reload(); await p.waitForSelector('.dock [data-do=mine]'); await p.click('.dock [data-do=mine]'); await p.waitForTimeout(400); }],
  ['[받은 견적서로 찾기]', '/interior/', async p => { await p.click('.dock [data-do=after]'); await p.waitForTimeout(400); }],
  ['세는 법과 정확도', '/how/'], ['아래 절까지 모두', '/']
].map(async ([name, url, act]) => { const p = await open(320, 568, url); await act?.(p); const over = await width(p); await p.context().close(); return { name, over }; }));
// 말마다·질문마다 한 쪽은 하나도 빼지 않고 연다. 말 이름 하나만 길어져도 그 쪽이 옆으로 넘치기 때문이다
const pages = (await Promise.all(FIELDS.map(id => import(`../content/${id}.mjs`)))).map(m => m.default), asked = id => JSON.parse(fs.readFileSync(path.join(ROOT, `data/${id}.json`))).questions;
for (const [name, urls] of [['말마다 한 쪽', pages.flatMap(f => f.words.map(w => `/${f.id}/${w.id}/`))], ['질문마다 한 쪽', pages.flatMap(f => asked(f.id).map(q => `/q/${q.slug}/`))], ['AI마다 한 쪽', fs.readdirSync(path.join(ROOT, 'public/ai'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => `/ai/${d.name}/`)]]) {
  const p = await open(320, 568, urls[0]); let over = 0;
  for (const url of urls) { const r = await p.goto(base + url); if (!r.ok()) throw new Error(`${url} ${r.status()}`); const x = await p.evaluate(() => document.fonts.ready.then(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)); if (x > 0) console.error('넘침', url, x); over = Math.max(over, x); }
  await p.context().close(); steps.push({ name: `${name}(${urls.length}쪽 모두)`, over });
}

// 첫 화면을 위에서부터 글로 옮긴다: 그림을 못 보는 사람도 배치, 글꼴, 색을 알 수 있게
const first = await open(390, 664, '/interior/'), view = () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth), css = e => getComputedStyle(e), size = e => +parseFloat(css(e).fontSize).toFixed(1);
  const font = e => `${css(e).fontFamily.includes('Hahmlet') ? '함렛' : 'IBM Plex Sans KR'} ${css(e).fontWeight}`, top = e => Math.round(e.getBoundingClientRect().top), text = e => e.innerText.replace(/\s+/g, ' ').trim();
  const hex = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return '#' + [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''); };
  const read = $('.key p').cloneNode(true); for (const s of read.querySelectorAll('select')) s.remove();
  const words = $$('.stage .w'), steps = [...new Set(words.map(size))], word = w => { const n = w.querySelector('small'); return text(w.querySelector('a')) + (n?.offsetWidth ? `(${text(n)})` : ''); }, one = s => words.filter(w => size(w) === s).slice(0, 2).map(word).join(', '), b = $$('.dock .b'), t = $('.dock .t'), key = $('.key p');
  const done = $('#stage').dataset.state === 'done', list = e => { const out = []; for (let x = e.nextElementSibling; x?.classList.contains('w'); x = x.nextElementSibling) if (x.offsetWidth) out.push(x); return out; };
  return { paper: hex(css($('#stage')).backgroundColor), ink: hex(css($('#stage')).color), rows: [
    [top($('.bar .name')), text($('.bar .name')), `${font($('.bar .name'))}, ${size($('.bar .name'))}px`],
    [top($('.bar nav')), $$('.bar nav a').map(text).join(' · '), `${font($('.bar nav a:not([aria-current])'))}, ${size($('.bar nav a'))}px. 지금 업종만 600에 밑줄`],
    [top($('h1')), text($('h1')), `${font($('h1'))}, ${size($('h1'))}px`],
    [top($('.state')), done ? text($('.state')) : '예시 상담이 두 줄로 지나간다', `${font($('.state'))}, ${size($('.state'))}px`],
    ...done ? $$('.cut:not(.rule)').map(c => { const w = list(c); return [top(c), `가는 금을 긋고 “${text(c)}” 아래에 ${w.map(word).join(', ')}`, `이름 ${size(c)}px, 말 ${font(w[0])}, ${[...new Set(w.map(size))].join('·')}px`]; })
      : [[top(words[0]), `들어야 할 말 ${words.length}개. ${steps.map(one).join(' / ')} …`, `${font(words[0])}, 다섯 단 ${steps.join('·')}px`]],
    [top(key), read.textContent.replace(/\s+/g, ' ').trim().split('. ').slice(0, 2).join('. ') + '. 출처와 측정 주', `${font(key)}, ${size(key)}px`],
    [top(b[0]), b.map(e => `[${text(e)}]`).join(' '), `${font(b[0])}, ${size(b[0])}px, 높이 ${Math.round(b[0].getBoundingClientRect().height)}px. 화면 아래에 붙는다`],
    [top(t), $$('.dock .t').map(e => `[${text(e)}]`).join(' '), `${font(t)}, ${size(t)}px`]] };
};
const look = await first.evaluate(view), last = await (await toEnd(first)).evaluate(view);
await browser.close();
const scene = look => ['| 위에서 | 보이는 것 | 글자 |', '| --- | --- | --- |', ...look.rows.sort((a, b) => a[0] - b[0]).map(([y, what, how]) => `| ${y}px | ${what} | ${how} |`)].join('\n');

const n = (v, d = 0) => v.toFixed(d), full = v => v <= 1 ? '다 들어감' : `${n(v)}px 아래로, 단추는 붙어 있음`;
const table = ['| 폰 화면 | 옆으로 넘침 | 첫 화면 | 끝난 화면 | [마이크 켜기] | 아래 단추·업종 이름과 말의 누를 자리 높이 | 말 글자 | 읽는 글 |', '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map(r => `| ${r.w}×${r.h} ${r.name} | ${n(Math.max(r.over, r.doneWide))}px | ${full(r.tall)} | ${full(r.done)} | 위에서 ${n(r.from * 100)}% 자리, 높이 ${n(r.height)}px | 단추 ${n(r.controls)}px, 말 ${n(r.tap)}px 이상 | ${n(r.small)}~${n(r.big)}px | ${n(r.read, 1)}px 이상 |`)].join('\n');
const ink = Math.min(...rows.map(r => r.ink)), thin = Math.min(...rows.map(r => r.thin));
fs.writeFileSync(path.join(ROOT, 'docs/phone.md'), `# 휴대폰 화면을 잰 값

[\`scripts/phone.mjs\`](../scripts/phone.mjs)가 업종 여섯을 폰 크기 여섯으로 열어, 첫 화면과 예시 상담이 끝난 화면을 쟀습니다.

## 첫 화면을 위에서부터

390×664(주소창이 있는 아이폰), 종이색 \`${look.paper}\`, 먹 \`${look.ink}\`

${scene(look)}

## 상담이 끝난 화면을 위에서부터

같은 폰에서 인테리어 예시 상담을 끝까지 튼 화면입니다.

${scene(last)}

## 폰 크기 여섯

칸마다 업종 여섯 가운데 가장 나쁜 값입니다.

${table}

- 첫 화면과 끝난 화면에서 출처 GenRank.com 링크의 한가운데를 짚으면 ${rows.every(r => r.link) ? '서른여섯 화면 모두 그 링크가 눌립니다' : '다른 것이 눌리는 화면이 있습니다'}.
- 종이색과 먹의 대비는 가장 낮은 업종도 ${n(ink, 1)}:1이고, 나온 말의 홀쭉한 글자는 ${n(thin, 1)}:1입니다.
- 가장 좁은 320px 폰에서 첫 화면 뒤의 화면도 옆으로 넘치지 않습니다: ${steps.map(s => `${s.name} ${n(s.over)}px`).join(', ')}.

화면 그림은 [screens.png](screens.png), 색과 글자와 여백을 정한 까닭은 [design.md](design.md)에 있습니다.
`);
console.log(scene(look)); console.log(scene(last)); console.log(table); console.log(`대비 ${n(ink, 1)}, 홀쭉한 글자 ${n(thin, 1)}`); console.log(steps.map(s => `${s.name} ${s.over}`).join(' | '));
if (rows.some(r => !r.link || r.over > 0 || r.end < 0 || r.doneWide > 0 || r.doneEnd < 0) || steps.some(s => s.over > 0)) { console.error('넘치거나 단추나 출처 링크가 가려진 화면이 있습니다'); process.exitCode = 1; }
