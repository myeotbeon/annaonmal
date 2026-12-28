// content(말 목록) + data(GenRank.com 답을 센 값) → public(정적 쪽).  node scripts/build.mjs
//   /                          첫 화면(인테리어)
//   /interior/                 업종마다 한 쪽      scripts/pages/field.mjs
//   /interior/late/ …          말마다 한 쪽        scripts/pages/word.mjs
//   /q/, /q/<질문>/ …          질문마다 한 쪽      scripts/pages/question.mjs
//   /ai/, /ai/<AI>/ …          AI마다 한 쪽        scripts/pages/ai.mjs
//   /how/                      세는 법과 정확도    scripts/pages/how.mjs
import fs from 'node:fs';
import path from 'node:path';
import { shell, bar, josa, gaji, SITE } from './lib/page.mjs';
import { FIELDS, visit } from './lib/fields.mjs';
import { fieldBody, client } from './pages/field.mjs';
import { quits } from './pages/six.mjs';
import { wordPage } from './pages/word.mjs';
import { questionPage, questionsPage } from './pages/question.mjs';
import { aiPage, aisPage, aiPages } from './pages/ai.mjs';
import { howPage } from './pages/how.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public');
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const save = (p, text) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const copy = (from, to) => fs.existsSync(path.join(ROOT, from)) && fs.cpSync(path.join(ROOT, from), path.join(OUT, to), { recursive: true });

// ── 읽기 ──
const fields = [];
for (const id of FIELDS) {
  const f = (await import(`../content/${id}.mjs`)).default, d = json(`data/${id}.json`);
  f.data = d;
  const whole = text => text.replace(/\( +\)/g, m => m.replace(/ /g, '\u00a0'));   // 채워 넣을 빈칸의 괄호가 줄 사이에서 갈라지지 않게 한다
  f.words = f.words.map(w => ({ ...w, write: { ...w.write, text: whole(w.write.text), ...(w.write.cap && { cap: { ...w.write.cap, plain: whole(w.write.cap.plain) } }) }, n: d.words[w.id].n, share: d.words[w.id].n / d.answers })).sort((a, b) => a.n - b.n);
  f.sample = fs.existsSync(path.join(ROOT, `src/sample/${id}.json`)) ? json(`src/sample/${id}.json`) : null;
  f.days = [...visit(f), ...f.days];
  fields.push(f);
}
const proof = fs.existsSync(path.join(ROOT, 'data/hearing.json')) ? json('data/hearing.json') : null;

// ── 쓰기 ──
fs.rmSync(OUT, { recursive: true, force: true });
const urls = [];
const put = (p, html) => { save(path.join(p, 'index.html'), html); urls.push(p); };
const ld = f => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: '안 나온 말', url: SITE + '/', applicationCategory: 'UtilitiesApplication', operatingSystem: '웹 브라우저', inLanguage: 'ko', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' }, description: '견적서를 앞에 두고 업체와 마주 앉았을 때 폰을 탁자에 켜 두면, 끝까지 안 나온 말만 남습니다.' })}</script>\n`;
const main = fields[0], picture = `업종마다 그만두는 말 하나와 그 말을 한 AI 답의 수를 적은 그림. ${quits(fields).map(({ f, w, n, answers }) => `${f.name} ‘${w.word}’ ${answers}편 가운데 ${n}편`).join(', ')}`;
put('/', shell({ path: '/', og: 'home', alt: picture, paper: main.paper, ink: main.ink, extra: ld(main), title: '안 나온 말: 상담에서 안 나온 말을 찾아 줍니다', desc: `견적서를 앞에 두고 업체와 마주 앉았을 때 폰을 탁자에 켜 두면, 끝까지 안 나온 말만 남습니다. ${fields.map(f => f.name).join(', ')} 상담에서 들어야 할 말을 AI 답 원문과 공정위 표준약관에서 골랐습니다.`, data: client(main), body: fieldBody(main, fields, proof, true) }));
for (const f of fields) {
  put(`/${f.id}/`, shell({ path: `/${f.id}/`, og: f.id, alt: `${f.scene}에서 들어야 할 말 ${gaji(f.words.length)}를 적은 그림. 예시 상담에서 나온 말은 홀쭉하고 안 나온 말은 굵다`, paper: f.paper, ink: f.ink, title: `${f.scene}에서 안 나온 말 찾기 | 안 나온 말`, desc: `${f.scene} 자리에 폰을 두면 ${f.words.slice(0, 3).map(w => `‘${w.word}’`).join(', ')}처럼 끝까지 안 나온 말만 남습니다. AI 답 ${f.data.answers}편과 ${josa(f.form.short, '을', '를')} 견주었습니다.`, data: client(f), body: fieldBody(f, fields, proof) }));
  for (const w of f.words) put(`/${f.id}/${w.id}/`, wordPage(f, w, fields));
  for (const q of f.data.questions) put(`/q/${q.slug}/`, questionPage(f, q, fields));
}
put('/q/', questionsPage(fields));
for (const me of aiPages(fields)) put(`/ai/${me.slug}/`, aiPage(me, fields));
put('/ai/', aisPage(fields));
put('/how/', howPage(fields, proof, json('data/audit.json')));
save('404.html', shell({ path: '/404', og: 'home', alt: picture, paper: main.paper, ink: main.ink, script: false, title: '없는 쪽입니다 | 안 나온 말', desc: '주소를 다시 확인해 주세요.', body: `<div class="one" style="min-height:100svh">${bar(fields)}<h1>없는 쪽입니다</h1><div class="go"><a class="b on" href="/">첫 화면으로</a></div></div>` }));
save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${main.data.weeks.at(-1)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
save('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
save('manifest.webmanifest', JSON.stringify({ name: '안 나온 말', short_name: '안 나온 말', start_url: '/', display: 'standalone', background_color: main.paper, theme_color: main.paper, lang: 'ko', icons: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] }));
for (const [a, b] of [['src/app.js', 'app.js'], ['src/listen.js', 'listen.js'], ['src/keep.js', 'keep.js'], ['src/ko.js', 'ko.js'], ['src/count.js', 'count.js'], ['src/fresh.js', 'fresh.js'], ['src/days.js', 'days.js'], ['src/fill.js', 'fill.js'], ['src/card.js', 'card.js'], ['src/sw.js', 'sw.js'], ['src/ear', 'ear'], ['src/fonts', 'fonts'], ['src/sample', 'sample'], ['src/og', 'og'], ['src/icons', '.'], ['model/dist', 'model'], ['vendor', 'vendor']]) copy(a, b);
console.log(`쪽 ${urls.length}개를 만들었습니다`);
