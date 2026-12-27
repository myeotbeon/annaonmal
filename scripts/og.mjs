// 링크를 보냈을 때 뜨는 그림과 앱 아이콘을 만든다(playwright-core와 크롬이 있는 컴퓨터에서).
//   PLAYWRIGHT=<playwright-core가 있는 package.json> CHROME=<크롬 실행 파일> node scripts/og.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { esc, gaji, span, size } from './lib/page.mjs'; import { quits } from './pages/six.mjs'; import { FIELDS } from './lib/fields.mjs'; import { josa } from './lib/page.mjs'; import { current, heardFrom, never } from './lib/ais.mjs'; import { aiPages } from './pages/ai.mjs';
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core');
const ROOT = path.resolve(import.meta.dirname, '..'), font = f => 'data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, 'src/fonts', f)).toString('base64');
const css = `@font-face{font-family:H;src:url(${font('hahmlet.woff2')});font-weight:100 900}@font-face{font-family:P;src:url(${font('plex-400.woff2')})}@font-face{font-family:P;src:url(${font('plex-600.woff2')});font-weight:600}
*{box-sizing:border-box;margin:0}body{font-family:P;word-break:keep-all}.og{width:1200px;height:630px;padding:56px 64px 48px;display:flex;flex-direction:column;overflow:hidden}
.og header{font:860 30px/1 H;letter-spacing:-.04em;display:flex;justify-content:space-between}.og footer{margin-top:auto;font-size:25px;line-height:1.5;display:flex;justify-content:space-between}
.w{font-family:H;font-weight:880;letter-spacing:-.045em;line-height:1.16;display:inline-block;margin-right:.46em;word-spacing:-.05em;white-space:nowrap}.said{font-weight:150;opacity:.6}
.fit{flex:1;min-height:0;margin:30px 0 20px;overflow:hidden}.fit .w{font-size:calc(var(--u,1)*var(--px)*1px)}`;
const pages = [], out = path.join(ROOT, 'src/og'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const frame = (f, side, body, foot) => `<div class="og" style="background:${f.paper};color:${f.ink}"><header><span>안 나온 말</span><span>${side}</span></header>${body}<footer>${foot}</footer></div>`;
const cloud = (f, d, said) => `<div class="fit">${f.words.slice().sort((a, b) => d.words[a.id].n - d.words[b.id].n).map(w => `<span class="w${said.has(w.id) ? ' said' : ''}" style="--px:${[0, 82, 66, 48, 37, 31][size(d.words[w.id].n / d.answers)]}">${w.word}</span>`).join('')}</div>`;
const all = [];
const fit = (text, max) => Math.min(max, Math.floor(1060 / (text.length * .88)));
for (const id of FIELDS) {
  const f = (await import(`../content/${id}.mjs`)).default, d = JSON.parse(fs.readFileSync(path.join(ROOT, `data/${id}.json`)));
  const sample = path.join(ROOT, `src/sample/${id}.json`), said = new Set(fs.existsSync(sample) ? JSON.parse(fs.readFileSync(sample)).lines.flatMap(l => l.hits.filter(h => h.sure).map(h => h.id)) : []);   // 비슷하게만 들린 말은 화면처럼 굵게 둔다
  const home = frame(f, f.name, cloud(f, d, said), `<b style="font:760 42px/1.2 H;letter-spacing:-.04em">${f.scene}에서 안 나온 말을 찾아 줍니다</b><span style="align-self:flex-end">출처 GenRank.com</span>`);
  all.push({ ...f, data: d }); pages.push([id, home]);
  for (const w of f.words) pages.push([`${id}-${w.id}`, frame(f, f.scene, `<div style="margin-top:auto;padding-top:10px"><span class="w" style="font-size:${fit(w.word, 190)}px">${w.word}</span></div><p style="font:700 40px/1.4 H;letter-spacing:-.035em;margin-top:14px">“${w.ask}”</p>`, `AI 답 ${d.answers}편 가운데 ${d.words[w.id].n || '한 '}편에${d.words[w.id].n ? ' 나온' : '도 안 나온'} 말. 출처 GenRank.com, ${span(d.weeks)}`)]);
  for (const q of d.questions) { const none = f.words.filter(w => !d.words[w.id].questions[q.slug]).sort((a, b) => d.words[a.id].n - d.words[b.id].n);
    pages.push([`q-${q.slug}`, frame(f, f.name, `<p style="font:700 42px/1.35 H;letter-spacing:-.035em;margin-top:40px">“${esc(q.text)}”</p><div class="fit">${none.slice(0, 7).map(w => `<span class="w" style="--px:76">${w.word}</span>`).join('')}</div>`, `AI 답 ${q.answers}편에 한 번도 안 나온 말 ${gaji(none.length)}. 출처 GenRank.com, ${span(d.weeks)}`)]); }
}
const first = (await import('../content/interior.mjs')).default;
// 첫 화면의 그림: 업종마다 제 색 띠에 그만두는 말을 적는다
const bands = (name, title, rows, foot) => `<div style="width:1200px;height:630px;overflow:hidden;display:flex;flex-direction:column"><div style="height:118px;padding:0 64px;background:${first.ink};color:${first.paper};display:flex;align-items:center;justify-content:space-between"><span style="font:880 58px/1 H;letter-spacing:-.045em">${name}</span><span style="font:760 48px/1 H;letter-spacing:-.04em">${title}</span></div>${
  rows.map(({ f, w, text }) => `<div style="flex:1;padding:0 64px;background:${f.paper};color:${f.ink};display:flex;align-items:center;justify-content:space-between"><span class="w" style="font-size:57px;margin:0">${w.word}</span><span style="font-size:33px;letter-spacing:-.02em"><b style="font-weight:600">${f.name}</b> ${text}</span></div>`).join('')}<div style="height:44px;padding:0 64px;background:${first.ink};color:${first.paper};display:flex;align-items:center;font:400 21px/1 P">${foot} 출처 GenRank.com, ${span(all.flatMap(f => f.data.weeks).sort())}</div></div>`;
pages.push(['home', bands('안 나온 말', '상담에서 안 나온 말을 찾아 줍니다', quits(all).map(({ f, w, n, answers }) => ({ f, w, text: `AI 답 ${answers}편 가운데 <b style="font-weight:600">${n}편</b>` })), '업종마다 그만두는 말 하나와 그 말을 한 AI 답의 수.')]);
// AI마다 한 쪽: 업종마다 그 AI의 답에 한 번도 안 나온 말 하나씩
const ais = aiPages(all);
for (const me of ais) pages.push([`ai-${me.slug}`, bands(`${josa(me.name, '이', '가')} 빠뜨린 말`, '', all.filter(f => current(f).includes(me.ai)).map(f => { const s = heardFrom(f, me.ai); return { f, w: never(s)[0]?.w, text: `답 ${s.answers}편에 한 번도 안 나온 말` }; }).filter(r => r.w), '안 나온 말. 업종마다 하나씩 적었습니다.')]);
pages.push(['ai', frame(first, '', `<div style="margin-top:30px">${ais.map(me => `<p style="font:800 44px/1.25 H;letter-spacing:-.04em;padding:6px 0;border-top:2px solid ${first.ink}">${me.name}</p>`).join('')}</div>`, '물어본 AI가 업체를 골라 줄 때 빠뜨린 말을 찾아 줍니다')]);
const firstData = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/interior.json')));
pages.push(['q', frame(first, '', `<div style="margin-top:44px">${firstData.questions.slice(0, 5).map(q => `<p style="font:700 40px/1.3 H;letter-spacing:-.035em;padding:13px 0;border-top:2px solid ${first.ink};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">“${esc(q.text)}”</p>`).join('')}</div>`, 'AI에게 이렇게 물었을 때, 답에 한 번도 안 나온 말')]);
pages.push(['how', frame(first, '', '<div style="margin:auto 0"><span class="w" style="font-size:120px">세는 법과<br>알아듣는 정확도</span></div>', 'AI 답에서 말을 세는 규칙과, 폰 안에서 말소리를 알아듣는 정확도')]);

const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--disable-gpu'] });
// 말을 그림 안에 꽉 채우는 크기를 찾는다. 출처 줄이 밀려나지 않게
const draw = async html => {
  document.querySelector('#x').innerHTML = html; await document.fonts.ready; const box = document.querySelector('.fit'); if (!box) return;
  let lo = .3, hi = 1.5; for (let i = 0; i < 12; i++) { const u = (lo + hi) / 2; box.style.setProperty('--u', u); if (box.scrollHeight <= box.clientHeight && box.scrollWidth <= box.clientWidth) lo = u; else hi = u; } box.style.setProperty('--u', lo);
};
const lanes = 4;
await Promise.all(Array.from({ length: lanes }, async (_, k) => {
  const p = await browser.newPage({ viewport: { width: 1200, height: 630 } }); await p.setContent(`<style>${css}</style><div id="x"></div>`); 
  for (let i = k; i < pages.length; i += lanes) { await p.evaluate(draw, pages[i][1]); await p.screenshot({ path: path.join(out, pages[i][0] + '.png') }); }
}));
// 아이콘: 굵은 ‘말’ 한 글자
const p = await browser.newPage({ viewport: { width: 512, height: 512 } });
const icon = px => `<style>${css}</style><div style="width:${px}px;height:${px}px;background:${first.paper};color:${first.ink};display:grid;place-items:center;overflow:hidden"><span style="font:900 ${px * .86}px/1 H;translate:0 -${px * .025}px">말</span></div>`;
for (const px of [512, 180]) { await p.setViewportSize({ width: px, height: px }); await p.setContent(icon(px)); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(ROOT, `src/icons/icon-${px}.png`) }); }
await browser.close(); console.log('그림', pages.length, '장');
