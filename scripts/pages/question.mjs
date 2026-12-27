// 질문마다 한 쪽: /q/home-remodeling-best-turnkey/ … 그 질문의 AI 답에 한 번도 안 나온 말
// 질문을 모은 쪽: /q/
import fs from 'node:fs';
import { esc, gaji, span, askUrl, source, shell, bar, foot } from '../lib/page.mjs';

// 공유 그림은 따로 그린다(scripts/og.mjs). 매주 갱신에서 새 질문이 생겨 아직 그림이 없으면 업종 그림을 쓴다
const picture = (f, q) => fs.existsSync(new URL(`../../src/og/q-${q.slug}.png`, import.meta.url)) ? `q-${q.slug}` : f.id;
const never = (f, q) => f.words.filter(w => !f.data.words[w.id].questions[q.slug]);

export function questionPage(f, q, fields) {
  const d = f.data, count = w => d.words[w.id].questions[q.slug] || 0, none = never(f, q), few = f.words.filter(w => count(w) && count(w) <= 2);
  return shell({
    path: `/q/${q.slug}/`, og: picture(f, q), alt: `“${q.text}” 아래에 AI 답 ${q.answers}편에 한 번도 안 나온 말을 굵게 적은 그림${none.length ? `: ${none.slice(0, 7).map(w => w.word).join(', ')}` : ''}`, paper: f.paper, ink: f.ink,
    title: `“${q.text}” AI 답에 안 나온 말${none.length ? ` ${gaji(none.length)}` : ''} | 안 나온 말`,
    desc: `“${q.text}” 이렇게 물었을 때 AI가 한 답 ${q.answers}편에 ${none.length ? `단 한 번도 안 나온 말: ${none.slice(0, 7).map(w => w.word).join(', ')}` : '모든 말이 한 번은 나왔습니다'}. ${span(d.weeks)}.`,
    body: `<div class="one">${bar(fields, f.id)}
<h1 class="ask">“${esc(q.text)}”</h1><p class="plain">AI 답 ${q.answers}편(${span(d.weeks)})에 ${none.length ? `${gaji(none.length)}는 한 번도 안 나왔습니다.` : '모든 말이 한 번은 나왔습니다.'}</p>
<ol class="words" style="margin-top:26px">${none.map(w => `<li class="w s1"><a href="/${f.id}/${w.id}/">${w.word}</a></li>`).join(' ')}</ol>
<div class="go"><a class="b on" href="/${f.id}/?q=${q.slug}">이 말들을 크게 띄운 화면 열기</a><a class="b" href="${askUrl(q.slug)}">GenRank.com에서 답 보기</a></div></div>
<main>${few.length ? `<section><h2>한두 편에만 나온 말</h2><ul class="index">${few.map(w => `<li><a href="/${f.id}/${w.id}/">${w.word}</a><span>${count(w)}편</span></li>`).join('')}</ul><p class="src" style="margin-top:14px">출처 <a href="${askUrl(q.slug)}">GenRank.com의 이 질문</a>, ${span(d.weeks)}.</p></section>` : ''}
<section><h2>답 ${q.answers}편은 이렇게 모았습니다</h2><p>GenRank.com이 매주 같은 질문을 여러 AI에게 묻고 답 원문을 보관합니다. 그 원문을 문장으로 나눠, 말마다 정한 규칙에 걸리는 문장이 있는지 보았습니다.</p><p class="src">출처 <a href="${askUrl(q.slug)}">GenRank.com 질문 “${esc(q.text)}”</a>, ${span(d.weeks)}. <a href="/how/">세는 규칙</a></p></section>
<section><h2>AI에게 물은 다른 질문</h2><ul class="index row">${d.questions.filter(x => x.slug !== q.slug).map(x => `<li><a href="/q/${x.slug}/">“${esc(x.text)}”</a><span>안 나온 말 ${never(f, x).length}</span></li>`).join('')}</ul><p class="src" style="margin-top:14px">${source(f)}</p></section></main>${foot(fields)}` });
}

export function questionsPage(fields) {
  const f = fields[0], total = fields.reduce((n, x) => n + x.data.questions.length, 0);
  return shell({
    path: '/q/', og: 'q', alt: `AI에게 업체를 물은 질문 다섯 개를 적은 그림. 첫 줄은 “${f.data.questions[0].text}”`, paper: f.paper, ink: f.ink, script: false,
    title: `AI에게 업체를 물은 질문 ${total}개와 안 나온 말 | 안 나온 말`,
    desc: `“${f.data.questions[0].text}”처럼 AI에게 업체를 물은 질문마다, 답에 단 한 번도 안 나온 말을 골랐습니다.`,
    body: `<div class="one">${bar(fields)}<h1 style="font-size:clamp(34px,9vw,84px)">AI에게 <br>이렇게 물었습니다</h1></div><main>
${fields.map(x => `<section><h2>${x.name}</h2><ul class="asks">${x.data.questions.map(q => { const none = never(x, q); return `<li><a class="q" href="/q/${q.slug}/">“${esc(q.text)}”</a><p>답 ${q.answers}편에 안 나온 말 ${none.length ? `${gaji(none.length)}: ${none.slice(0, 6).map(w => w.word).join(', ')}${none.length > 6 ? ' …' : ''}` : '없음'}</p><p class="src"><a href="${askUrl(q.slug)}">GenRank.com에서 이 질문의 답 보기</a>, ${span(x.data.weeks)}</p></li>`; }).join('')}</ul></section>`).join('\n')}
</main>${foot(fields)}` });
}
