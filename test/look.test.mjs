// 꾸밈의 약속을 지키는지 본다. 이 사이트의 모양은 글자 굵기와 크기, 업종의 종이색과 잉크색만으로 만든다.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const files = (dir, end) => fs.readdirSync(path.join(ROOT, dir), { recursive: true }).filter(f => f.endsWith(end)).map(f => path.join(dir, f));
const css = read('src/app.css').replace(/\/\*[\s\S]*?\*\//g, ''), code = [...files('src', '.js'), ...files('scripts/pages', '.mjs'), 'scripts/lib/page.mjs'].map(f => [f, read(f)]);

test('그라데이션, 그림자, 흐림을 쓰지 않는다', () => {
  for (const [f, text] of [['src/app.css', css], ...code]) assert.doesNotMatch(text, /gradient\(|box-shadow|text-shadow|drop-shadow|backdrop-filter|blur\(/, f);
});
test('둥근 모서리는 3px뿐이다. 떠 있는 둥근 카드를 만들지 않는다', () => {
  for (const [f, text] of [['src/app.css', css], ...code]) for (const [, r] of text.matchAll(/border-radius:\s*([^;}"]+)/g)) assert.match(r.trim(), /^(3px|0)$/, f);
  assert.doesNotMatch(css, /border-\w+-\w+-radius/);
});
test('아이콘을 쓰지 않는다. 그림은 답 한 편을 세로줄 하나로 그린 것과, 보내기 전에 보여 주는 결과 그림뿐이다', () => {
  assert.deepEqual([...css.matchAll(/url\(([^)]+)\)/g)].map(m => m[1]).filter(u => !/^\/fonts\/[\w-]+\.woff2$/.test(u)), []);
  for (const [f, text] of code) {
    assert.doesNotMatch(text, /<picture\b|linearGradient|radialGradient/i, f);
    for (const [img] of text.matchAll(/<img\b[^>]*/g)) assert.match(img, /^<img class="card"/, f); for (const [svg] of text.matchAll(/<svg\b[^>]*/g)) assert.match(svg, /preserveAspectRatio="none"/, f);
  }
});
test('글꼴은 함렛과 IBM Plex Sans KR 둘이다', () => {
  assert.deepEqual([...css.matchAll(/@font-face\s*{[^}]*?font-family:\s*['"]?([^;'"}]+)/g)].map(m => m[1].trim()).filter((x, i, a) => a.indexOf(x) === i).sort(), ['Hahmlet', 'Plex']);
});
test('이모지와 그림 글자를 쓰지 않는다', () => {
  for (const [f, text] of [['src/app.css', css], ...code, ...files('content', '.mjs').map(f => [f, read(f)])]) { const hit = /\p{Extended_Pictographic}|\uFE0F/u.exec(text); assert.ok(!hit, `${f} ${hit?.[0]}`); }
});
test('색은 업종마다 종이색과 잉크색 둘이고, 글자와 바탕의 대비가 7:1을 넘는다', async () => {
  const light = hex => { const [r, g, b] = hex.match(/\w\w/g).map(x => parseInt(x, 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  for (const f of files('content', '.mjs')) { const { paper, ink, id } = (await import('../' + f.replace(/\\/g, '/'))).default; assert.match(paper + ink, /^(#[0-9a-f]{6}){2}$/i, id); assert.ok((light(paper) + .05) / (light(ink) + .05) > 7, id); }
});
