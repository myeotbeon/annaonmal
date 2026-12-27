// AI마다 한 쪽: /ai/naver-ai-briefing/ … 업체를 골라 달라는 질문에 그 AI가 한 답에서 빠진 말
// AI를 모은 쪽: /ai/
// 추천이나 우열을 견주지 않는다. 상담에 가는 사람이 자기가 물어본 AI에게서 못 들은 말을 챙기게 한다.
// ‘안 나온 말’은 상담에서 업체가 하지 않은 말에만 쓴다. AI가 하지 않은 말은 ‘빠뜨린 말’이라고 적는다.
import fs from 'node:fs';
import { GENRANK, gaji, josa, day, span, catUrl, shell, bar, foot } from '../lib/page.mjs';
import { ENOUGH, about, where, everywhere, current, heardFrom, never, less, quitting } from '../lib/ais.mjs';
import { aiName } from '../../src/ko.js';

const BIG = 6, link = (f, w) => `<a href="/${f.id}/${w.id}/">${w.word}</a>`, big = (f, w) => `<a class="w" href="/${f.id}/${w.id}/">${w.word}</a>`;
/** 다른 AI보다 눈에 띄게 덜 말한 것 하나를 글로 */
const seldom = s => less(s).slice(0, 1).map(({ w, n, rest }) => `${josa(`‘${w.word}`, '’은', '’는')} ${s.answers}편 가운데 ${n}편에만 나왔습니다. 나머지 AI의 답에서는 ${s.others}편 가운데 ${rest}편에 나왔습니다.`).join('');
/** 답이 적으면 우연히 빠진 말일 수 있다 */
const thin = s => s.answers < ENOUGH ? `센 답이 ${s.answers}편뿐이라, 다시 물으면 나올 수도 있습니다.` : '';
/** ‘나머지 AI’에 든, 이제는 재지 않는 AI: 코파일럿, 구글 AI 모드 */
const gone = fields => { const list = Object.entries(fields[0].data.until).filter(([ai, week]) => fields.every(f => f.data.until[ai] === week)); return list.length ? ` 나머지 AI의 답에는 ${day(list[0][1])} 측정까지만 있는 ${list.map(([ai]) => aiName(ai)).join(', ')}의 답도 들어 있습니다.` : ''; };
// 공유 그림은 따로 그린다(scripts/og.mjs). 매주 갱신에서 새 AI가 생겨 아직 그림이 없으면 AI를 모은 그림을 쓴다
const drawn = slug => fs.existsSync(new URL(`../../src/og/ai-${slug}.png`, import.meta.url)), names = list => `물어볼 수 있는 AI ${list.length}곳의 이름을 적은 그림: ${list.map(x => x.name).join(', ')}`;

/** 업종 쪽의 [어느 AI에게 물어보고 가시나요?] 절에 붙는 목록 */
export const aisOf = f => `<ul class="asks">${current(f).map(ai => { const s = heardFrom(f, ai), none = never(s); return `<li><a class="q" href="/ai/${s.slug}/#${f.id}">${s.name}</a>${where(ai) && ` <span class="src">${where(ai)}</span>`}<p>답 ${s.answers}편${none.length ? `이 모두 빠뜨린 말 ${gaji(none.length)}: ${none.slice(0, BIG).map(x => x.w.word).join(', ')}${none.length > BIG ? ' …' : ''}` : '에 모든 말이 한 번은 나왔습니다'}</p>${seldom(s) && `<p>${seldom(s)}</p>`}${thin(s) && `<p>${thin(s)}</p>`}<p class="src"><a href="/${f.id}/?ai=${s.slug}">이 AI의 답으로 글자 크기 맞추기</a></p></li>`; }).join('')}</ul>`;

export function aiPage(me, fields) {
  const mine = fields.filter(f => current(f).includes(me.ai)).map(f => ({ f, s: heardFrom(f, me.ai) })).filter(x => x.s.answers), sum = key => mine.reduce((n, x) => n + key(x), 0), f = fields[0];
  const list = quitting(fields), weeks = mine.flatMap(x => x.f.data.weeks).sort(), when = span([weeks[0], weeks.at(-1)]);
  // 머리글의 편수는 아래에 펼치는 업종의 것만 더한다. 그 업종에서 측정이 끝난 AI의 답까지 넣으면 펼친 편수의 합과 어긋난다
  const answers = sum(x => x.s.answers), back = sum(x => x.f.data.askedBy[me.ai] || 0), asked = sum(x => x.f.data.questions.length), kept = sum(x => x.s.asks), quit = sum(x => x.s.quit);
  return shell({
    path: `/ai/${me.slug}/`, og: drawn(me.slug) ? `ai-${me.slug}` : 'ai', alt: drawn(me.slug) ? `‘${josa(me.name, '이', '가')} 빠뜨린 말’이라고 크게 적고 업종마다 하나씩 적은 그림` : names(list), paper: f.paper, ink: f.ink,
    title: `${josa(me.name, '이', '가')} 업체를 골라 줄 때 빠뜨린 말 | 안 나온 말`,
    desc: `${mine.map(x => x.f.name).join(', ')} 업체를 골라 달라고 물었을 때 ${josa(me.name, '이', '가')} 한 답 ${answers}편이 모두 빠뜨린 말입니다. 상담에서 직접 물어보세요. ${when}.`,
    body: `<div class="one">${bar(fields)}
<h1 style="font-size:clamp(38px,10.4vw,104px)">${josa(me.name, '이', '가')} <br>빠뜨린 말</h1>
<p class="plain">${about(me.ai)} 업체를 골라 달라는 질문 ${asked}개에 한 답 ${answers + back}편(<a href="${GENRANK}">GenRank.com</a> ${when})${back ? ` 가운데, “어느 지역에서 찾으세요?”처럼 되묻기만 하고 끝난 ${back}편을 뺐습니다. 남은 ${answers}편${kept < asked ? `은 질문 ${kept}개에 한 답입니다` : '을 셌습니다'}.` : '을 셌습니다.'} 그만두거나 취소할 때를 말한 답은 ${quit ? `${quit}편입니다` : '한 편도 없습니다'}.</p></div>
<main>
<section style="padding-top:0"><ol class="six gaps">
${mine.map(({ f, s }) => { const none = never(s), more = none.slice(BIG); return `<li id="${f.id}" style="--paper:${f.paper};--ink:${f.ink}"><div><p><b>${f.name}</b> 답 ${s.answers}편${none.length ? `이 모두 빠뜨린 말 ${gaji(none.length)}` : '에 모든 말이 한 번은 나왔습니다.'}</p>${none.slice(0, BIG).map(x => big(f, x.w)).join(' ')}</div><div>${more.length ? `<p>이 밖에 빠뜨린 말: ${more.map(x => link(f, x.w)).join(', ')}</p>` : ''}${seldom(s) && `<p>${seldom(s)}</p>`}${thin(s) && `<p>${thin(s)}</p>`}<p><a href="/${f.id}/?ai=${me.slug}">이 말들을 크게 띄운 ${f.scene} 화면 열기</a></p></div></li>`; }).join('\n')}
</ol>
<p class="src">출처 ${mine.map(({ f }) => `<a href="${catUrl(f.categories[0])}">GenRank.com ${f.name}</a> ${span(f.data.weeks)}`).join(', ')}.${mine.some(({ s }) => seldom(s)) ? gone(mine.map(x => x.f)) : ''}</p></section>
<section><h2>빠뜨렸다는 말의 뜻</h2><p>업체를 골라 달라고 물었을 때 먼저 알려 주지 않았다는 뜻입니다. 그 말을 콕 집어 다시 물으면 알려 줄 수도 있습니다. 하지만 모르는 말은 물을 수 없습니다. 그래서 상담 자리에서 볼 수 있게 큰 글자로 띄워 둡니다. <a href="/how/">세는 규칙</a></p></section>
<section><h2>다른 AI에게도 물어보셨나요?</h2><ul class="index row">${list.filter(x => x.ai !== me.ai).map(x => `<li><a href="/ai/${x.slug}/">${x.name}</a><span>${where(x.ai)}</span></li>`).join('')}</ul></section>
</main>${foot(fields)}` });
}

export function aisPage(fields) {
  const f = fields[0], list = quitting(fields), weeks = fields.flatMap(x => x.data.weeks).sort();
  /** 여섯 업종에서 다른 AI는 자주 말했는데 이 AI의 답은 모두 빠뜨린 말 둘 */
  const gaps = me => fields.filter(x => current(x).includes(me.ai)).map(x => { const s = heardFrom(x, me.ai); return { x, s, top: never(s)[0] }; }).filter(g => g.top?.rest && g.s.answers >= ENOUGH).sort((a, b) => b.top.rest / b.s.others - a.top.rest / a.s.others).slice(0, 2);
  return shell({
    path: '/ai/', og: 'ai', alt: names(list), paper: f.paper, ink: f.ink, script: false,
    title: '어느 AI에게 물어보셨나요: AI마다 빠뜨린 말 | 안 나온 말',
    desc: `${list.map(x => x.name).join(', ')}. 업체를 골라 달라고 물었을 때 AI마다 답에서 빠뜨린 말을 골랐습니다. ${span([weeks[0], weeks.at(-1)])}.`,
    body: `<div class="one">${bar(fields)}<h1 style="font-size:clamp(34px,9vw,84px)">어느 AI에게 <br>물어보셨나요</h1><p class="plain">같은 질문을 같은 주에 물어도 빠뜨리는 말은 AI마다 다릅니다. 물어본 AI를 고르면, 그 AI가 한 번도 안 한 말을 모두 볼 수 있습니다.</p></div><main>
<section><ul class="asks tall">${list.map(me => { const g = gaps(me); return `<li><a class="q" href="/ai/${me.slug}/">${me.name}</a> <span class="src">${where(me.ai)}</span>${g.length ? `<p class="list">${g.map(({ x, top }) => big(x, top.w)).join(' ')}</p><p>${g.map(({ x, s, top }) => `${josa(`‘${top.w.word}`, '’은', '’는')} ${x.name} 답 ${s.answers}편에`).join(', ')} 한 번도 안 나왔습니다.</p>` : ''}</li>`; }).join('')}</ul>
<p class="src">출처 ${fields.map(x => `<a href="${catUrl(x.categories[0])}">GenRank.com ${x.name}</a> ${span(x.data.weeks)}`).join(', ')}.</p></section>
</main>${foot(fields)}` });
}

/** 쪽을 만들 AI 모두 */
export const aiPages = fields => quitting(fields).filter(x => x.answers && everywhere(fields).includes(x.ai));
