// content(말 목록) + data(센 값) → public(정적 쪽).  node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { esc, madi, day, span, askUrl, catUrl, size, tally, quotes, shell, foot, SITE, REPO } from './lib/page.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public');
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const save = (p, text) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const copy = (from, to) => fs.existsSync(path.join(ROOT, from)) && fs.cpSync(path.join(ROOT, from), path.join(OUT, to), { recursive: true });

// ── 읽기 ──
const order = ['interior', 'moving', 'gym', 'pilates', 'postpartum', 'funeral'];
const fields = [];
for (const id of order) {
  if (!fs.existsSync(path.join(ROOT, `content/${id}.mjs`)) || !fs.existsSync(path.join(ROOT, `data/${id}.json`))) continue;
  const f = (await import(`../content/${id}.mjs`)).default, d = json(`data/${id}.json`);
  f.data = d;
  f.words = f.words.map(w => ({ ...w, n: d.words[w.id].n, share: d.words[w.id].n / d.answers })).sort((a, b) => a.n - b.n);
  f.sample = fs.existsSync(path.join(ROOT, `src/sample/${id}.json`)) ? json(`src/sample/${id}.json`) : null;
  fields.push(f);
}
const proof = fs.existsSync(path.join(ROOT, 'data/hearing.json')) ? json('data/hearing.json') : null;

// ── 조각 ──
const nav = on => `<nav aria-label="상담 종류">${fields.map(f => `<a href="/${f.id}/"${f.id === on ? ' aria-current="page"' : ''}>${f.name}</a>`).join('')}</nav>`;
const client = f => ({
  id: f.id, name: f.name, other: f.other, scene: f.scene, answers: f.data.answers, form: f.form, letter: f.letter,
  words: f.words.map(w => ({ id: w.id, word: w.word, ask: w.ask, n: w.n, size: size(w.share), clause: w.clause, why: w.why, write: w.write, say: w.say.map(r => r instanceof RegExp ? { re: r.source } : r) })),
  sample: f.sample && { src: `/sample/${f.id}.mp3`, seconds: f.sample.seconds, lines: f.sample.lines }
});

function stage(f) {
  const d = f.data, rare = f.words[0], often = f.words.at(-1);
  return `<section class="stage" id="stage" data-state="idle" aria-label="${f.scene}">
<i class="level" aria-hidden="true"></i>
<header class="bar"><a class="name" href="/">안 나온 말</a>${nav(f.id)}</header>
<div class="lead"><h1>상담받는 동안 폰을 탁자에 두세요.<br>끝나면 안 나온 말만 남습니다.</h1><p class="state" role="status"></p></div>
<ol class="words">
${f.words.map(w => `<li class="w s${size(w.share)}" data-id="${w.id}"><a href="/${f.id}/${w.id}/">${w.word}</a></li>`).join('\n')}
</ol>
<ol class="talk" aria-label="상담에서 들린 말"></ol>
<p class="key">큰 글자일수록 AI 답에 드물게 나온 말입니다. ‘${rare.word}’는 답 ${d.answers}편 가운데 ${rare.n}편, ‘${often.word}’은 ${often.n}편. 출처 <a href="${catUrl(f.categories[0])}">GenRank.com ${f.name} 질문 ${d.questions.length}개</a>, ${span(d.weeks)}.</p>
<div class="dock"><button class="b on" data-do="listen">상담 듣기</button>${f.sample ? `<button class="b" data-do="sample">견본 상담 틀기 <small>${Math.round(f.sample.seconds)}초</small></button>` : ''}
<div class="more"><button class="t" data-do="paste">견적서나 문자를 받았다면 붙여 넣기</button></div></div>
</section>`;
}

function fieldBody(f) {
  const d = f.data, found = f.words.filter(w => w.clause && w.write.from === 'form' && w.share <= .04);
  return `${stage(f)}
<main>
<section id="found"><h2>${f.found.title}</h2>
<p>${f.found.text.replace('{n}', d.answers).replace('{w}', d.weeks.length)}</p>
<ol class="found">${found.map(w => `<li><div class="left"><p class="src">${f.form.short} ${w.clause.art}</p><h3><a href="/${f.id}/${w.id}/">${w.word}</a></h3><p class="plain">${w.clause.text}</p>${w.harm ? `<p class="src">${f.harm.text} 가운데 ${w.harm}</p>` : ''}</div>
<div><p class="n">AI 답 ${d.answers}편 가운데 ${w.n}편이 이 말을 했습니다</p>${tally(d, w.id)}${quotes(d.words[w.id].quotes.slice(0, 2), d)}${w.n > 2 ? `<p class="src"><a href="/${f.id}/${w.id}/">나머지 답도 읽기</a></p>` : ''}</div></li>`).join('\n')}</ol>
<p class="src">조항: <a href="${f.form.url}">${f.form.no} ${f.form.name}</a>, ${f.form.date}. 답: GenRank.com, ${span(d.weeks)}. 금 하나가 답 한 편이고, 긴 금이 그 말을 한 답입니다.</p></section>

<section id="all"><h2>${f.scene}에서 들어야 할 말 ${madi(f.words.length)}</h2>
<p>말마다 소리 내어 읽을 질문과 계약서에 옮겨 적을 문장을 붙여 두었습니다. 옆의 수는 그 말을 한 AI 답입니다.</p>
<ul class="index">${f.words.map(w => `<li><a href="/${f.id}/${w.id}/">${w.word}</a><span>${w.n}편</span></li>`).join('')}</ul>
<p class="src" style="margin-top:14px">AI 답 ${d.answers}편 기준. 출처 GenRank.com, ${span(d.weeks)}.</p></section>

<section id="questions"><h2>AI에게 이렇게만 묻고 상담에 간다면</h2>
<p>질문마다 AI 답을 모두 뒤져, 단 한 편에도 안 나온 말을 골랐습니다.</p>
<ul class="asks">${d.questions.map(q => { const none = f.words.filter(w => !d.words[w.id].questions[q.slug]); return `<li><a class="q" href="/q/${q.slug}/">“${esc(q.text)}”</a><p>${none.length ? `답 ${q.answers}편에 안 나온 말 ${madi(none.length)}: ${none.slice(0, 6).map(w => w.word).join(', ')}${none.length > 6 ? ' …' : ''}` : `답 ${q.answers}편에 모든 말이 한 번은 나왔습니다`}</p><p class="src"><a href="${askUrl(q.slug)}">GenRank.com에서 이 질문의 답 보기</a>, ${span(d.weeks)}</p></li>`; }).join('')}</ul></section>

<section id="sound"><h2>소리는 폰 밖으로 나가지 않습니다</h2>
<p>말소리를 글자로 바꾸는 파일을 폰에 내려받아 폰 안에서 돌립니다. 이 사이트에는 소리를 받을 서버가 없고, 한 번 받아 두면 비행기 모드에서도 듣습니다. 소리는 글자로 바뀌는 즉시 버리고, 걸린 말 앞뒤 몇 어절만 폰에 남깁니다.</p>
${proof ? `<p>${proof.line}</p>` : ''}<p class="src"><a href="/how/">세는 법과 알아듣는 정확도</a></p></section>

<section id="shop"><h2>${f.other}라면, 손님이 묻기 전에</h2>
<p>홈페이지 소개 글이나 견적서 양식을 붙여 넣어 보세요. 손님이 끝내 못 듣고 돌아갈 말이 굵게 남습니다. <button class="t" data-do="paste">우리 글 붙여 넣기</button></p></section>
</main>
${foot(fields)}`;
}

function wordPage(f, w) {
  const d = f.data, q = d.words[w.id], share = `AI 답 ${d.answers}편 가운데 ${w.n}편`;
  const rest = f.words.filter(x => x.id !== w.id);
  return shell({
    path: `/${f.id}/${w.id}/`, og: `${f.id}-${w.id}`, paper: f.paper, ink: f.ink,
    title: `${w.word}: ${f.scene}에서 물어볼 말 | 안 나온 말`,
    desc: `“${w.ask}” ${w.clause ? `${f.form.short} ${w.clause.art}에 있는 약속입니다. ` : ''}${share}에 나온 말입니다.`,
    data: { ...client(f), only: w.id }, body: `<div class="one"><header class="bar"><a class="name" href="/">안 나온 말</a>${nav(f.id)}</header>
<h1>${w.word}</h1><p class="ask">“${w.ask}”</p>
<div class="go"><a class="b on" href="/${f.id}/">${f.scene} 듣기</a><button class="b" data-do="copy" data-text="${esc(w.ask)}">질문 복사</button></div></div>
<main>
${w.clause ? `<section><h2>${f.form.short} ${w.clause.art}</h2><p>${w.clause.text}</p>${w.harm ? `<p>${f.harm.text} 가운데 ${w.harm}이 이 일이었습니다.</p>` : ''}<p class="src"><a href="${f.form.url}">${f.form.no} ${f.form.name}</a>, ${f.form.date}</p></section>` : ''}
${!w.clause && w.why ? `<section><h2>왜 묻나요</h2><p>${w.why}</p></section>` : ''}
${w.note ? `<section><h2>직접 확인하는 곳</h2><p>${w.note.text}</p><p class="src"><a href="${w.note.url}">${w.note.link}</a></p></section>` : ''}
<section><h2>계약서에 이렇게 적습니다</h2><p class="copy">${w.write.text}</p><p class="src">${w.write.from === 'form' ? `${f.form.name}의 문구를 짧게 줄였습니다.` : `${f.form.short}에는 없는 약속이라 이 사이트가 쓴 예문입니다.`} <button class="t" data-do="copy" data-text="${esc(w.write.text)}">문장 복사</button></p></section>
<section><h2>${share}</h2>${tally(d, w.id)}<p class="src">금 하나가 답 한 편, 긴 금이 이 말을 한 답입니다. 출처 <a href="${catUrl(f.categories[0])}">GenRank.com</a>, ${span(d.weeks)}.</p>
${q.quotes.length ? `<p style="margin-top:26px">${w.n <= 8 && q.quotes.length >= w.n ? '이 말을 한 답은 이것이 전부입니다.' : '이 말을 한 답 가운데 몇 편입니다.'}</p>${quotes(q.quotes, d)}` : ''}</section>
<section><h2>함께 들어야 할 말</h2><ul class="index">${rest.slice(0, 12).map(x => `<li><a href="/${f.id}/${x.id}/">${x.word}</a><span>${x.n}편</span></li>`).join('')}</ul></section>
</main>${foot(fields)}` });
}

function questionPage(f, q) {
  const d = f.data, count = w => d.words[w.id].questions[q.slug] || 0;
  const none = f.words.filter(w => !count(w)), few = f.words.filter(w => count(w) && count(w) <= 2);
  return shell({
    path: `/q/${q.slug}/`, og: `q-${q.slug}`, paper: f.paper, ink: f.ink,
    title: `“${q.text}” AI 답에 안 나온 말 ${madi(none.length)} | 안 나온 말`,
    desc: `이 질문에 AI가 한 답 ${q.answers}편에 단 한 번도 안 나온 말: ${none.slice(0, 8).map(w => w.word).join(', ')}. ${span(d.weeks)}.`,
    data: client(f), body: `<div class="one"><header class="bar"><a class="name" href="/">안 나온 말</a>${nav(f.id)}</header>
<h1 class="ask">“${esc(q.text)}”</h1><p class="plain">AI 답 ${q.answers}편에 ${none.length ? `${madi(none.length)}는 한 번도 안 나왔습니다.` : '모든 말이 한 번은 나왔습니다.'}</p>
<ol class="words" style="margin-top:26px">${none.map(w => `<li class="w s1"><a href="/${f.id}/${w.id}/">${w.word}</a></li>`).join(' ')}</ol>
<div class="go"><a class="b on" href="/${f.id}/">${f.scene} 듣기</a><a class="b" href="${askUrl(q.slug)}">GenRank.com에서 답 보기</a></div></div>
<main>${few.length ? `<section><h2>한두 편에만 나온 말</h2><ul class="index">${few.map(w => `<li><a href="/${f.id}/${w.id}/">${w.word}</a><span>${count(w)}편</span></li>`).join('')}</ul></section>` : ''}
<section><h2>답 ${q.answers}편은 이렇게 모았습니다</h2><p>GenRank.com이 매주 같은 질문을 여러 AI에게 묻고 답 원문을 보관합니다. 그 원문을 문장으로 나눠, 말마다 정한 규칙에 걸리는 문장이 있는지 보았습니다.</p><p class="src">출처 <a href="${askUrl(q.slug)}">GenRank.com 질문 “${esc(q.text)}”</a>, ${span(d.weeks)}. <a href="/how/">세는 규칙</a></p></section></main>${foot(fields)}` });
}

function howPage() {
  const f = fields[0];
  return shell({ path: '/how/', og: 'how', paper: f.paper, ink: f.ink, script: false,
    title: '세는 법과 알아듣는 정확도 | 안 나온 말', desc: 'AI 답에서 말을 세는 규칙, 폰 안에서 말소리를 알아듣는 방법, 견본 상담으로 잰 정확도를 적었습니다.',
    body: `<div class="one"><header class="bar"><a class="name" href="/">안 나온 말</a>${nav('')}</header><h1 style="font-size:clamp(34px,9vw,84px)">세는 법과<br>알아듣는 정확도</h1></div><main>
<section><h2>AI 답을 세는 법</h2><p>GenRank.com은 매주 같은 질문을 여러 AI에게 묻고 답의 원문을 보관합니다. 업체를 골라 달라는 질문의 원문을 API로 받아 문장으로 나눈 뒤, 말마다 정한 규칙에 걸리는 문장이 하나라도 있으면 ‘그 말을 한 답’으로 셌습니다. 드물게 나온 말은 걸린 문장을 모두 읽어 규칙을 고쳤습니다. 규칙은 <a href="${REPO}/tree/main/content">저장소의 content 폴더</a>에 그대로 있습니다.</p>
<ul class="index row">${fields.map(x => `<li><a href="/${x.id}/">${x.name}</a><span>질문 ${x.data.questions.length}개, 답 ${x.data.answers}편</span></li>`).join('')}</ul>
<p class="src">출처 GenRank.com: ${fields.map(x => `<a href="${catUrl(x.categories[0])}">${x.name}</a> ${span(x.data.weeks)}`).join(', ')}</p></section>
<section><h2>말소리를 알아듣는 법</h2><p>한국어 말소리를 글자로 바꾸는 작은 모델(Moonshine tiny-ko, 8비트)을 폰에 내려받아 폰 안에서 돌립니다.</p><p>받아 적은 글은 두 가지로 봅니다. 먼저 말마다 정한 낱말이 있는지 찾습니다. 받아쓰기가 자모 한두 개를 틀려도 같은 낱말로 봅니다. 그다음, 낱말 없이 풀어서 한 말을 점수표로 찾습니다. “뜯어낸 거 갖다 버리는 값은 누가 냅니까”에는 ‘철거’가 없지만 철거 이야기입니다. 점수표는 상담 말투를 모아 가르쳤습니다.</p></section>
<section><h2>글자 굵기는 세 가지입니다</h2><ol class="three"><li><span class="w s1 said">잔금 미루기</span><p>분명히 나온 말. 상담이 끝나면 화면에서 빠집니다.</p></li><li><span class="w s1 maybe">잔금 미루기</span><p>비슷한 말만 들린 말. 누르면 무엇이 들렸는지 보여 주고, 그 말이었는지 직접 고릅니다.</p></li><li><span class="w s1">잔금 미루기</span><p>안 나온 말. 끝까지 남습니다.</p></li></ol>
<p>나왔는데 굵게 남은 말은 한 번 더 물으면 그만입니다. 안 나왔는데 지운 말은 끝내 묻지 못합니다. 그래서 애매하면 지우지 않습니다.</p></section>${proof ? `\n<section><h2>얼마나 잘 알아듣나</h2>${proof.html}</section>` : ''}
<section><h2>못 하는 것</h2><p>말이 나왔다는 것과 제대로 답했다는 것은 다릅니다. 이 도구는 말이 나왔는지만 듣습니다. 안 나온 말이 있다고 해서 그 업체가 나쁘다는 뜻도 아닙니다. 물어보면 됩니다.</p></section>
</main>${foot(fields)}` });
}

// ── 쓰기 ──
fs.rmSync(OUT, { recursive: true, force: true });
const urls = [];
const put = (p, html) => { save(path.join(p, 'index.html'), html); urls.push(p); };
const ld = f => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: '안 나온 말', url: SITE + '/', applicationCategory: 'UtilitiesApplication', operatingSystem: '웹 브라우저', inLanguage: 'ko', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' }, description: '상담받는 동안 폰을 탁자에 두면, 끝났을 때 안 나온 말만 남습니다.' })}</script>\n`;
const main = fields[0];
put('/', shell({ path: '/', og: 'home', paper: main.paper, ink: main.ink, extra: ld(main), title: '안 나온 말: 상담받는 동안 폰을 탁자에 두세요', desc: `상담이 끝나면 안 나온 말만 남습니다. ${fields.map(f => f.name).join(', ')} 상담에서 들어야 할 말을 AI 답 원문과 공정위 표준계약서에서 모았습니다.`, data: client(main), body: fieldBody(main) }));
for (const f of fields) {
  put(`/${f.id}/`, shell({ path: `/${f.id}/`, og: f.id, paper: f.paper, ink: f.ink, title: `${f.scene}에서 안 나온 말 찾기 | 안 나온 말`, desc: `${f.scene} 자리에 폰을 두면 ${f.words.slice(0, 5).map(w => w.word).join(', ')}처럼 끝까지 안 나온 말만 남습니다. AI 답 ${f.data.answers}편과 ${f.form.short}를 견주었습니다.`, data: client(f), body: fieldBody(f) }));
  for (const w of f.words) put(`/${f.id}/${w.id}/`, wordPage(f, w));
  for (const q of f.data.questions) put(`/q/${q.slug}/`, questionPage(f, q));
}
put('/how/', howPage());
save('404.html', shell({ path: '/404', og: 'home', paper: main.paper, ink: main.ink, script: false, title: '없는 쪽입니다 | 안 나온 말', desc: '주소를 다시 확인해 주세요.', body: `<div class="one" style="min-height:100svh"><header class="bar"><a class="name" href="/">안 나온 말</a>${nav('')}</header><h1>없는 쪽입니다</h1><div class="go"><a class="b on" href="/">첫 화면으로</a></div></div>` }));
save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${main.data.weeks.at(-1)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
save('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
save('manifest.webmanifest', JSON.stringify({ name: '안 나온 말', short_name: '안 나온 말', start_url: '/', display: 'standalone', background_color: main.paper, theme_color: main.paper, lang: 'ko', icons: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] }));
for (const [a, b] of [['src/app.css', 'app.css'], ['src/app.js', 'app.js'], ['src/listen.js', 'listen.js'], ['src/keep.js', 'keep.js'], ['src/ko.js', 'ko.js'], ['src/sw.js', 'sw.js'], ['src/ear', 'ear'], ['src/fonts', 'fonts'], ['src/sample', 'sample'], ['src/og', 'og'], ['src/icons', '.'], ['model/dist', 'model'], ['vendor', 'vendor']]) copy(a, b);
console.log(`쪽 ${urls.length}개를 만들었습니다`);
