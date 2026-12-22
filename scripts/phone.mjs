// 휴대폰 화면을 재서 docs/phone.md에 적는다(playwright-core와 크롬이 있는 컴퓨터에서, 먼저 node scripts/serve.mjs를 켜 두고).
//   PLAYWRIGHT=<playwright-core가 있는 package.json> CHROME=<크롬 실행 파일> node scripts/phone.mjs [주소]
// 업종 여섯을 폰 크기 여섯으로 열어 넘침, 단추 자리, 글자 크기, 누를 자리, 대비를 잰다. 표에는 업종 여섯 가운데 가장 나쁜 값을 적는다.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core');
const base = process.argv[2] || 'http://localhost:4173', ROOT = path.resolve(import.meta.dirname, '..');
const FIELDS = ['interior', 'moving', 'gym', 'pilates', 'postpartum', 'funeral'];
const SIZES = [[320, 568, '아이폰 SE 1세대'], [360, 640, '작은 안드로이드'], [375, 667, '아이폰 SE'], [390, 664, '아이폰, 주소창이 있을 때'], [412, 780, '갤럭시 S'], [430, 800, '아이폰 플러스']];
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
    words: $$('.stage .w').map(px), tap: Math.min(...$$('.stage .w').map(e => Math.max(26, box(e).height))),
    read: Math.min(...$$('.lead h1, .lead p, .key p, .dock button').map(px)),
    ink: ratio(paper, getComputedStyle(stage).color), thin: ratio(paper, thin)
  };
};
const open = async (w, h, url) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await ctx.newPage();
  await p.goto(base + url); await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.waitForTimeout(500); return p;
};
const width = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const rows = await Promise.all(SIZES.map(async ([w, h, name]) => {
  const all = await Promise.all(FIELDS.map(async f => { const p = await open(w, h, `/${f}/`), m = await p.evaluate(measure); await p.context().close(); return m; }));
  const most = pick => Math.max(...all.map(pick)), least = pick => Math.min(...all.map(pick));
  return {
    w, h, name, over: most(m => m.over), tall: most(m => m.tall), from: least(m => m.button.from), end: least(m => m.button.end), height: least(m => m.button.height),
    controls: least(m => m.controls), tap: least(m => m.tap), small: least(m => Math.min(...m.words)), big: most(m => Math.max(...m.words)), read: least(m => m.read), ink: least(m => m.ink), thin: least(m => m.thin)
  };
}));

// 첫 화면 뒤의 화면들: 가장 좁은 폰에서 옆으로 넘치지 않는지
const steps = await Promise.all([
  ['상담이 끝난 화면', '/gym/', async p => { await p.click('.dock [data-do=after]'); await p.click('[data-act=paste]'); await p.click('[data-fill]'); await p.click('.sheet .b.on'); await p.waitForTimeout(1500); }],
  ['한 마디 묻기', '/gym/', async p => { await p.click('.stage .w'); await p.waitForTimeout(400); }],
  ['[상담이 벌써 끝났나요?]', '/postpartum/', async p => { await p.click('.dock [data-do=after]'); await p.waitForTimeout(400); }],
  ['말마다 한 쪽', '/moving/icancel/'], ['질문마다 한 쪽', '/q/home-remodeling-best-apartment-2/'], ['세는 법과 정확도', '/how/'], ['아래 절까지 모두', '/']
].map(async ([name, url, act]) => { const p = await open(320, 568, url); await act?.(p); const over = await width(p); await p.context().close(); return { name, over }; }));
await browser.close();

const n = (v, d = 0) => v.toFixed(d), full = r => r.tall <= 1 ? '다 들어감' : `${n(r.tall)}px 아래로, 단추는 붙어 있음`;
const table = ['| 폰 화면 | 옆으로 넘침 | 첫 화면 | [상담 듣기] | 누를 자리 | 말 글자 | 읽는 글 |', '| --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map(r => `| ${r.w}×${r.h} ${r.name} | ${n(r.over)}px | ${full(r)} | 위에서 ${n(r.from * 100)}% 자리, 높이 ${n(r.height)}px | 단추 ${n(r.controls)}px, 말 ${n(r.tap)}px 이상 | ${n(r.small)}~${n(r.big)}px | ${n(r.read, 1)}px 이상 |`)].join('\n');
const ink = Math.min(...rows.map(r => r.ink)), thin = Math.min(...rows.map(r => r.thin));
fs.writeFileSync(path.join(ROOT, 'docs/phone.md'), `# 휴대폰 화면을 잰 값

[\`scripts/phone.mjs\`](../scripts/phone.mjs)가 업종 여섯을 폰 크기 여섯으로 열어 쟀습니다. 칸마다 업종 여섯 가운데 가장 나쁜 값입니다.

${table}

- 종이색과 먹의 대비는 가장 낮은 업종도 ${n(ink, 1)}:1이고, 나온 말의 홀쭉한 글자는 ${n(thin, 1)}:1입니다.
- 가장 좁은 320px 폰에서 첫 화면 뒤의 화면도 옆으로 넘치지 않습니다: ${steps.map(s => `${s.name} ${n(s.over)}px`).join(', ')}.

화면 그림은 [screens.png](screens.png), 색과 글자와 여백을 정한 까닭은 [design.md](design.md)에 있습니다.
`);
console.log(table); console.log(`대비 ${n(ink, 1)}, 홀쭉한 글자 ${n(thin, 1)}`); console.log(steps.map(s => `${s.name} ${s.over}`).join(' | '));
if (rows.some(r => r.over > 0 || r.end < 0) || steps.some(s => s.over > 0)) { console.error('넘치거나 단추가 가려진 화면이 있습니다'); process.exitCode = 1; }
