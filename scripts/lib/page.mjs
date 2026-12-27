// 쪽의 겉틀과 여러 쪽이 함께 쓰는 조각
import fs from 'node:fs';
export const SITE = process.env.SITE_URL || 'https://annaonmal.vercel.app';
export const GENRANK = 'https://www.genrank.com/ko-kr';
export const REPO = 'https://github.com/myeotbeon/annaonmal';
import { esc, gaji, clock, josa, day, size, ends, span, askUrl, aiName } from '../../src/ko.js';
export { esc, gaji, clock, josa, day, size, ends, span, askUrl };

export const catUrl = key => `${GENRANK}/c/${key}`;

/** 데이터 옆마다 붙이는 출처: GenRank.com의 그 카테고리나 질문으로 가는 링크와 측정 주 */
export const source = (f, tail = '') => `출처 <a href="${catUrl(f.categories[0])}">GenRank.com ${f.name}</a>, ${span(f.data.weeks)}.${tail}`;

/** 피해 통계: 원문으로 가는 링크와 그 가운데 이 말에 닿는 몫. 다른 자료에서 온 수는 말에 harmUrl을 따로 적는다 */
export const hurt = (f, w) => `<a href="${w.harmUrl || f.harm.url}">${f.harm.text}</a> 가운데 ${w.harm}`;

/** 꾸밈을 쪽 안에 넣는다. 파일을 한 번 더 받지 않아도 첫 화면이 그려진다. 맨 앞 설명만 남기고 나머지 설명과 빈칸은 뺀다 */
const css = fs.readFileSync(new URL('../../src/app.css', import.meta.url), 'utf8');
const head = css.slice(0, css.indexOf('*/') + 2), style = head + '\n' + css.slice(head.length).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').trim();

/** app.js와 거기서 부르는 파일 모두. 미리 받게 해 두지 않으면 네 차례에 걸쳐 받느라, 느린 통신에서 글자 크기를 맞추는 일이 글꼴보다 늦다 */
const parts = new Set(); (function add(at) { parts.add(at); for (const [, to] of fs.readFileSync(new URL('../../src' + at, import.meta.url), 'utf8').matchAll(/^import .* from '(.+)';/gm)) { const p = new URL(to, SITE + at).pathname; if (!parts.has(p)) add(p); } })('/app.js');

/** 이름과 업종 메뉴 */
export const bar = (fields, on = '') => `<header class="bar"><a class="name" href="/">안 나온 말</a><nav aria-label="상담 종류">${fields.map(f => `<a href="/${f.id}/"${f.id === on ? ' aria-current="page"' : ''}>${f.name}</a>`).join('')}</nav></header>`;

/** 답 한 편이 세로줄 하나. 그 말을 한 답은 길고 진하게. 줄은 측정 주 */
export function tally(data, word) {
  const said = new Set(data.words[word].marks), widest = Math.max(...Object.values(data.byWeek));
  let i = 0;
  return `<div class="tally" role="img" aria-label="측정 주마다 답 한 편을 세로줄 하나로 그렸습니다. 이런 말이 나온 답은 ${said.size}편입니다.">` + data.weeks.map(week => {
    let o = '', x = '';
    for (let k = 0; k < data.byWeek[week]; k++, i++) if (said.has(i)) x += `M${k * 5 + 1} 0h2.6v14h-2.6z`; else o += `M${k * 5 + 1} 8h1.4v6h-1.4z`;
    return `<span>${day(week)}</span><svg viewBox="0 0 ${widest * 5} 14" preserveAspectRatio="none" aria-hidden="true"><path class="o" d="${o}"/><path class="x" d="${x}"/></svg>`;
  }).join('') + '</div>';
}

export const quotes = (list, data) => `<ul class="quotes">${list.map(q => `<li>“${esc(q.text)}”<span class="by">${esc(aiName(q.ai))}, ${day(q.week)} 측정. 물은 말: <a href="${askUrl(q.slug)}">${esc(data.questions.find(x => x.slug === q.slug).text)}</a></span></li>`).join('')}</ul>`;

/** og는 공유 그림의 이름, alt는 그 그림에 적힌 것을 글로 옮긴 것(scripts/og.mjs가 그린다) */
export function shell({ path, title, desc, paper, ink, og, alt, body, data, script = true, extra = '' }) {
  const url = SITE + path;
  return `<!doctype html>
<html lang="ko"${paper ? ` style="--paper:${paper};--ink:${ink}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="안 나온 말"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og/${og}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${paper || '#9fd0c0'}">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="manifest" href="/manifest.webmanifest">
${script ? [...parts].map(p => `<link rel="modulepreload" href="${p}">\n`).join('') : ''}${['hahmlet', 'plex-400', 'plex-600'].map(f => `<link rel="preload" href="/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
<style>
${style}
</style>
${extra}</head>
<body>
${body}
${data ? `<script type="application/json" id="field">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n` : ''}${script ? '<script type="module" src="/app.js"></script>\n' : ''}</body>
</html>
`;
}

export function foot(fields) {
  return `<footer class="foot">
<p><b>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a></b> — AI에게 업체를 물은 답의 원문과 측정 주를 GenRank.com API v2로 받아 세었습니다. 편수는 AI가 그 말을 했는지를 센 것이고, 업체의 품질이나 순위와는 관계가 없습니다.</p>
<p>조항은 공정거래위원회가 공개한 표준계약서와 표준약관에서 옮겼습니다. 이 사이트는 법률 상담을 대신하지 않습니다.</p>
<p>말소리 알아듣기: Powered by Moonshine AI. 말소리 구간 찾기: Silero VAD. 글꼴: 함렛, IBM Plex Sans KR.</p>
<p>${fields.map(f => `<a href="/${f.id}/">${f.name}</a>`).join(' &nbsp; ')} &nbsp; <a href="/q/">AI에게 물은 질문</a> &nbsp; <a href="/ai/">AI마다 빠뜨린 말</a> &nbsp; <a href="/how/">세는 법과 알아듣는 정확도</a> &nbsp; <a href="${REPO}">코드</a></p>
</footer>`;
}
